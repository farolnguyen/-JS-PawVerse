import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import Category from '../src/models/Category.js';
import Brand from '../src/models/Brand.js';
import Product from '../src/models/Product.js';
import Voucher from '../src/models/Voucher.js';
import Order from '../src/models/Order.js';
import { nextSeq } from '../src/utils/sequence.js';

describe('API smoke (in-memory Mongo)', () => {
  let app;
  let mongod;
  let seededProductId;
  let seededCategoryId;
  let seededBrandId;
  let seededVoucherCode;
  let seededVoucherId;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();
    process.env.JWT_SECRET = 'test-secret-key-minimum-32-characters-long!!';
    process.env.SESSION_SECRET = 'jest-session';
    const { connectDb } = await import('../src/config/database.js');
    await connectDb();
    ({ default: app } = await import('../src/app.js'));

    // Seed minimal catalog required for cart/order tests.
    seededCategoryId = await nextSeq('category');
    await Category.create({
      idCategory: seededCategoryId,
      tenCategory: 'Danh muc jest',
      moTa: 'mo ta',
      hinhAnh: null,
      trangThai: 'Hoạt động',
    });
    seededBrandId = await nextSeq('brand');
    await Brand.create({
      idBrand: seededBrandId,
      tenBrand: 'Brand jest',
      moTa: 'mo ta',
      logo: null,
      trangThai: 'Hoạt động',
    });
    seededProductId = await nextSeq('product');
    await Product.create({
      idProduct: seededProductId,
      tenProduct: 'San pham jest',
      moTa: 'mo ta',
      categoryId: seededCategoryId,
      brandId: seededBrandId,
      giaBan: 100000,
      giaGoc: 120000,
      giaKhuyenMai: null,
      soLuongTonKho: 100,
      soLuongDaBan: 0,
      isFeatured: false,
      isEnabled: true,
      productImages: [{ imageUrl: 'http://example.com/a.jpg', isThumbnail: true, displayOrder: 0 }],
    });

    // Seed a voucher for coupon apply/order tests.
    seededVoucherId = await nextSeq('voucher');
    seededVoucherCode = 'JEST10';
    await Voucher.create({
      idVoucher: seededVoucherId,
      maVoucher: seededVoucherCode,
      tenVoucher: 'Voucher jest 10k',
      moTa: 'test',
      voucherType: 'FIXED_AMOUNT',
      discountValue: 10000,
      minOrderAmount: 5000,
      maxUsage: 100,
      usedCount: 0,
      ngayBatDau: new Date(Date.now() - 86400000),
      ngayKetThuc: new Date(Date.now() + 86400000),
      isFirstTimeOnly: false,
      isActive: true,
      categoryId: seededCategoryId,
      brandId: seededBrandId,
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('GET /api/auth/captcha returns challenge envelope', async () => {
    const res = await request(app).get('/api/auth/captcha');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.captchaToken).toBeDefined();
  });

  it('POST /api/auth/register then GET /api/public/products', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      username: 'jestuser1',
      email: 'jestuser1@example.com',
      password: 'Password1!',
      fullName: 'Jest User',
    });
    expect(reg.status).toBe(200);
    expect(reg.body.success).toBe(true);
    expect(reg.body.data.accessToken).toBeDefined();

    const prods = await request(app).get('/api/public/products');
    expect(prods.status).toBe(200);
    expect(prods.body.success).toBe(true);
  });

  it('cart -> voucher apply -> order -> review -> list orders', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      username: 'jestuser2',
      email: 'jestuser2@example.com',
      password: 'Password1!',
      fullName: 'Jest User 2',
      soDienThoai: '0123456789',
    });
    const token = reg.body.data.accessToken;

    const cartAdd = await request(app)
      .post('/api/user/cart/add')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: seededProductId, quantity: 2 });
    expect(cartAdd.status).toBe(200);
    expect(cartAdd.body.success).toBe(true);

    const cartGet = await request(app)
      .get('/api/user/cart')
      .set('Authorization', `Bearer ${token}`);
    expect(cartGet.status).toBe(200);
    expect(cartGet.body.success).toBe(true);
    expect(Array.isArray(cartGet.body.data.items)).toBe(true);

    const couponApply = await request(app)
      .post('/api/user/coupons/apply')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: seededVoucherCode.toLowerCase() });
    expect(couponApply.status).toBe(200);
    expect(couponApply.body.success).toBe(true);
    expect(couponApply.body.data.maVoucher).toBe(seededVoucherCode);

    const orderCreate = await request(app)
      .post('/api/user/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'Jest User 2',
        email: 'jestuser2@example.com',
        phone: '0123456789',
        shippingAddress: 'Dia chi 1',
        shippingWard: 'Phuong 1',
        shippingDistrict: 'Quan 1',
        shippingCity: 'Hồ Chí Minh',
        paymentMethod: 'CASH',
        note: 'Test order',
        voucherCode: seededVoucherCode,
      });
    expect(orderCreate.status).toBe(200);
    expect(orderCreate.body.success).toBe(true);
    expect(orderCreate.body.data.orderId).toBeDefined();

    // Force delivered status so review endpoint can validate delivered orders.
    await Order.updateOne(
      { idOrder: orderCreate.body.data.orderId },
      { trangThaiOrder: 'DELIVERED' }
    );

    const reviewCreate = await request(app)
      .post('/api/user/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({
        productId: seededProductId,
        rating: 5,
        comment: 'good',
      });
    expect(reviewCreate.status).toBe(200);
    expect(reviewCreate.body.success).toBe(true);
    expect(reviewCreate.body.data.reviewId).toBeDefined();

    const ordersList = await request(app)
      .get('/api/user/orders')
      .query({ page: 0, size: 10 })
      .set('Authorization', `Bearer ${token}`);
    expect(ordersList.status).toBe(200);
    expect(ordersList.body.success).toBe(true);
    expect(ordersList.body.data.content).toBeDefined();
  });

  it('wishlist and notifications endpoints', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      username: 'jestuser3',
      email: 'jestuser3@example.com',
      password: 'Password1!',
      fullName: 'Jest User 3',
    });
    const token = reg.body.data.accessToken;

    const wlAdd = await request(app)
      .post('/api/user/wishlist/add')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: seededProductId });
    expect(wlAdd.status).toBe(200);
    expect(wlAdd.body.success).toBe(true);

    const wlGet = await request(app)
      .get('/api/user/wishlist')
      .set('Authorization', `Bearer ${token}`);
    expect(wlGet.status).toBe(200);
    expect(wlGet.body.success).toBe(true);
    expect(Array.isArray(wlGet.body.data)).toBe(true);
    expect(wlGet.body.data.length).toBeGreaterThanOrEqual(1);

    const unread = await request(app)
      .get('/api/user/notifications/unread-count')
      .set('Authorization', `Bearer ${token}`);
    expect(unread.status).toBe(200);
    expect(unread.body.success).toBe(true);
    expect(unread.body.data.count).toBeDefined();

    const notifs = await request(app)
      .get('/api/user/notifications')
      .query({ page: 0, size: 10 })
      .set('Authorization', `Bearer ${token}`);
    expect(notifs.status).toBe(200);
    expect(notifs.body.success).toBe(true);
    expect(notifs.body.data.content).toBeDefined();

    const markAll = await request(app)
      .put('/api/user/notifications/mark-all-read')
      .set('Authorization', `Bearer ${token}`);
    expect(markAll.status).toBe(200);
    expect(markAll.body.success).toBe(true);
  });
});
