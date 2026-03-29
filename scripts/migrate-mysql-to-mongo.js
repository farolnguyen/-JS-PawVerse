/**
 * One-off migration: SQL Server (legacy schema) → MongoDB (Mongoose collections).
 * Requires: MSSQL_* env vars, MONGODB_URI, run from backend-node/: `npm run migrate`
 *
 * Options:
 *   --drop   Drop the target Mongo database before import (destructive).
 *
 * Verifies counts vs SQL Server at end (stdout).
 */
import 'dotenv/config';
import sql from 'mssql';
import mongoose from 'mongoose';
import Counter from '../src/models/Counter.js';
import User from '../src/models/User.js';
import Category from '../src/models/Category.js';
import Brand from '../src/models/Brand.js';
import Product from '../src/models/Product.js';
import Cart from '../src/models/Cart.js';
import Wishlist from '../src/models/Wishlist.js';
import Voucher from '../src/models/Voucher.js';
import Order from '../src/models/Order.js';
import Review from '../src/models/Review.js';
import PetProfile from '../src/models/PetProfile.js';
import ServiceBooking from '../src/models/ServiceBooking.js';
import Notification from '../src/models/Notification.js';
import ActivityLog from '../src/models/ActivityLog.js';

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pawverse_db';

function num(v) {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function dt(v) {
  if (v == null) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function mapRole(tenRole) {
  const u = String(tenRole || 'USER').toUpperCase();
  return ['USER', 'ADMIN', 'STAFF'].includes(u) ? u : 'USER';
}

async function seedCounter(name, maxId) {
  if (!maxId || maxId < 1) return;
  await Counter.findOneAndUpdate({ _id: name }, { $max: { seq: maxId } }, { upsert: true, new: true });
}

function requireEnv(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env ${name} (required for SQL Server migration)`);
  return v;
}

function sqlServerConfig() {
  const host = process.env.MSSQL_HOST || '127.0.0.1';
  const port = Number(process.env.MSSQL_PORT || 1433);
  const database = process.env.MSSQL_DATABASE || 'pawverse_db';
  const user = requireEnv('MSSQL_USER');
  const password = requireEnv('MSSQL_PASSWORD');
  return {
    user,
    password,
    server: host,
    port,
    database,
    options: {
      encrypt: false,
      trustServerCertificate: true,
    },
    pool: { max: 5, min: 0, idleTimeoutMillis: 30000 },
  };
}

async function q(pool, queryText) {
  const result = await pool.request().query(queryText);
  return result.recordset || [];
}

async function main() {
  const drop = process.argv.includes('--drop');
  const pool = await sql.connect(sqlServerConfig());

  await mongoose.connect(mongoUri);
  if (drop) {
    await mongoose.connection.dropDatabase();
    console.log('Dropped Mongo database');
  }

  const userRows = await q(
    pool,
    `
    SELECT u.*, r.ten_role AS role_name
    FROM [users] u
    JOIN [roles] r ON u.id_role = r.id_role
  `
  );
  const users = userRows.map((u) => ({
    idUser: num(u.id_user),
    username: u.username,
    email: u.email,
    passwordHash: u.password_hash || '',
    fullName: u.full_name,
    soDienThoai: u.so_dien_thoai ?? undefined,
    diaChi: u.dia_chi ?? undefined,
    phuongXa: u.phuong_xa ?? undefined,
    quanHuyen: u.quan_huyen ?? undefined,
    tinhThanhPho: u.tinh_thanh_pho ?? undefined,
    ngaySinh: u.ngay_sinh ? dt(u.ngay_sinh) : undefined,
    gioiTinh: u.gioi_tinh ?? undefined,
    avatar: u.avatar ?? undefined,
    roleName: mapRole(u.role_name),
    isLocked: Boolean(u.is_locked),
    lockTimeHours: u.lock_time_hours != null ? num(u.lock_time_hours) : undefined,
    lockedUntil: dt(u.locked_until),
    failedLoginAttempts: num(u.failed_login_attempts) ?? 0,
    emailVerified: Boolean(u.email_verified),
    oauthProvider: u.oauth_provider ?? undefined,
    oauthProviderId: u.oauth_provider_id ?? undefined,
    refreshToken: u.refresh_token ?? undefined,
    refreshTokenExpiry: dt(u.refresh_token_expiry),
    ngayTao: dt(u.ngay_tao) || new Date(),
    ngayCapNhat: dt(u.ngay_cap_nhat) || new Date(),
  }));
  if (users.length) await User.insertMany(users);

  const catRows = await q(pool, `SELECT * FROM [categories]`);
  const categories = catRows.map((c) => ({
    idCategory: num(c.id_category),
    tenCategory: c.ten_category,
    moTa: c.mo_ta ?? undefined,
    hinhAnh: c.hinh_anh ?? undefined,
    trangThai: c.trang_thai ?? 'Hoạt động',
    ngayTao: dt(c.ngay_tao) || new Date(),
    ngayCapNhat: dt(c.ngay_cap_nhat) || new Date(),
  }));
  if (categories.length) await Category.insertMany(categories);

  const brandRows = await q(pool, `SELECT * FROM [brands]`);
  const brands = brandRows.map((b) => ({
    idBrand: num(b.id_brand),
    tenBrand: b.ten_brand,
    moTa: b.mo_ta ?? undefined,
    logo: b.logo ?? undefined,
    trangThai: b.trang_thai ?? 'Hoạt động',
    ngayTao: dt(b.ngay_tao) || new Date(),
    ngayCapNhat: dt(b.ngay_cap_nhat) || new Date(),
  }));
  if (brands.length) await Brand.insertMany(brands);

  const imgRows = await q(
    pool,
    `SELECT * FROM [product_images] ORDER BY id_product ASC, display_order ASC, id_image ASC`
  );
  const imgsByProduct = new Map();
  for (const im of imgRows) {
    const pid = num(im.id_product);
    if (!imgsByProduct.has(pid)) imgsByProduct.set(pid, []);
    imgsByProduct.get(pid).push({
      imageUrl: im.image_url,
      isThumbnail: Boolean(im.is_thumbnail),
      displayOrder: num(im.display_order) ?? 0,
    });
  }

  const prodRows = await q(pool, `SELECT * FROM [products]`);
  const products = prodRows.map((p) => ({
    idProduct: num(p.id_product),
    tenProduct: p.ten_product,
    moTa: p.mo_ta ?? undefined,
    categoryId: num(p.id_category),
    brandId: num(p.id_brand),
    giaBan: num(p.gia_ban) ?? 0,
    giaGoc: num(p.gia_goc) ?? undefined,
    giaKhuyenMai: num(p.gia_khuyen_mai) ?? undefined,
    soLuongTonKho: num(p.so_luong_ton_kho) ?? 0,
    soLuongDaBan: num(p.so_luong_da_ban) ?? 0,
    trongLuong: p.trong_luong ?? undefined,
    mauSac: p.mau_sac ?? undefined,
    xuatXu: p.xuat_xu ?? undefined,
    ngaySanXuat: dt(p.ngay_san_xuat) ?? undefined,
    hanSuDung: dt(p.han_su_dung) ?? undefined,
    isFeatured: Boolean(p.is_featured),
    isEnabled: p.is_enabled !== false && p.is_enabled !== 0,
    soLanXem: num(p.so_lan_xem) ?? 0,
    avgRating: num(p.avg_rating) ?? 0,
    totalReviews: num(p.total_reviews) ?? 0,
    productImages: imgsByProduct.get(num(p.id_product)) || [],
    ngayTao: dt(p.ngay_tao) || new Date(),
    ngayCapNhat: dt(p.ngay_cap_nhat) || new Date(),
  }));
  if (products.length) await Product.insertMany(products);

  const cartRows = await q(pool, `SELECT * FROM [carts]`);
  const itemRows = await q(pool, `SELECT * FROM [cart_items]`);
  const itemsByCart = new Map();
  for (const it of itemRows) {
    const cid = num(it.id_cart);
    if (!itemsByCart.has(cid)) itemsByCart.set(cid, []);
    itemsByCart.get(cid).push({
      cartItemId: num(it.id_cart_item),
      productId: num(it.id_product),
      soLuong: num(it.so_luong) ?? 1,
    });
  }
  const carts = cartRows.map((c) => ({
    idCart: num(c.id_cart),
    userId: num(c.id_user),
    items: itemsByCart.get(num(c.id_cart)) || [],
    ngayTao: dt(c.ngay_tao) || new Date(),
    ngayCapNhat: dt(c.ngay_cap_nhat) || new Date(),
  }));
  if (carts.length) await Cart.insertMany(carts);

  const wlRows = await q(pool, `SELECT * FROM [wishlists]`);
  const wishlists = wlRows.map((w) => ({
    idWishlist: num(w.id_wishlist),
    userId: num(w.id_user),
    productId: num(w.id_product),
    ngayTao: dt(w.ngay_tao) || new Date(),
    ngayCapNhat: dt(w.ngay_cap_nhat) || new Date(),
  }));
  if (wishlists.length) await Wishlist.insertMany(wishlists);

  const vRows = await q(pool, `SELECT * FROM [vouchers]`);
  const vouchers = vRows.map((v) => ({
    idVoucher: num(v.id_voucher),
    maVoucher: v.ma_voucher,
    tenVoucher: v.ten_voucher,
    moTa: v.mo_ta ?? undefined,
    voucherType: v.voucher_type,
    discountValue: num(v.discount_value) ?? undefined,
    discountPercentage: v.discount_percentage != null ? num(v.discount_percentage) : undefined,
    maxDiscountAmount: num(v.max_discount_amount) ?? undefined,
    minOrderAmount: num(v.min_order_amount) ?? 0,
    maxUsage: v.max_usage != null ? num(v.max_usage) : 999999,
    usedCount: num(v.used_count) ?? 0,
    ngayBatDau: v.ngay_bat_dau ? dt(v.ngay_bat_dau + 'T00:00:00') : undefined,
    ngayKetThuc: v.ngay_ket_thuc ? dt(v.ngay_ket_thuc + 'T23:59:59') : undefined,
    isFirstTimeOnly: Boolean(v.is_first_time_only),
    isActive: v.is_active !== false && v.is_active !== 0,
    categoryId: v.id_category != null ? num(v.id_category) : undefined,
    brandId: v.id_brand != null ? num(v.id_brand) : undefined,
    ngayTao: dt(v.ngay_tao) || new Date(),
    ngayCapNhat: dt(v.ngay_cap_nhat) || new Date(),
  }));
  if (vouchers.length) await Voucher.insertMany(vouchers);

  const ordRows = await q(
    pool,
    `
    SELECT o.*, v.ma_voucher AS ma_voucher_join
    FROM [orders] o
    LEFT JOIN [vouchers] v ON o.id_voucher = v.id_voucher
  `
  );
  const oiRows = await q(pool, `SELECT * FROM [order_items] ORDER BY id_order, id_order_item`);
  const oiByOrder = new Map();
  for (const oi of oiRows) {
    const oid = num(oi.id_order);
    if (!oiByOrder.has(oid)) oiByOrder.set(oid, []);
    oiByOrder.get(oid).push({
      orderItemId: num(oi.id_order_item),
      productId: oi.id_product != null ? num(oi.id_product) : null,
      tenProduct: oi.ten_product,
      hinhAnh: oi.hinh_anh ?? undefined,
      donGia: num(oi.don_gia) ?? 0,
      soLuong: num(oi.so_luong) ?? 0,
      thanhTien: num(oi.thanh_tien) ?? 0,
    });
  }

  const orders = ordRows.map((o) => ({
    idOrder: num(o.id_order),
    userId: num(o.id_user),
    maOrder: o.ma_order ?? undefined,
    tenKhachHang: o.ten_khach_hang,
    hoTen: o.ho_ten,
    email: o.email,
    soDienThoai: o.so_dien_thoai,
    diaChiGiaoHang: o.dia_chi_giao_hang,
    phuongXa: o.phuong_xa ?? undefined,
    quanHuyen: o.quan_huyen ?? undefined,
    tinhThanhPho: o.tinh_thanh_pho ?? undefined,
    idVoucher: o.id_voucher != null ? num(o.id_voucher) : undefined,
    maVoucherSnapshot: o.ma_voucher_join ?? undefined,
    phiVanChuyen: num(o.phi_van_chuyen) ?? 0,
    tongTienSanPham: num(o.tong_tien_san_pham) ?? 0,
    tongTien: num(o.tong_tien) ?? 0,
    tienGiamGia: num(o.tien_giam_gia) ?? 0,
    tongTienCuoiCung: num(o.tong_tien_cuoi_cung) ?? 0,
    trangThaiOrder: o.trang_thai_order,
    phuongThucThanhToan: o.phuong_thuc_thanh_toan,
    trangThaiThanhToan: o.trang_thai_thanh_toan,
    ngayDatHang: dt(o.ngay_dat_hang) ?? undefined,
    ngayGiaoHangThucTe: dt(o.ngay_giao_hang_thuc_te) ?? undefined,
    trackingNumber: o.tracking_number ?? undefined,
    ngayGiaoHangDuKien: dt(o.ngay_giao_hang_du_kien) ?? undefined,
    ngayHuy: dt(o.ngay_huy) ?? undefined,
    ghiChu: o.ghi_chu ?? undefined,
    orderItems: oiByOrder.get(num(o.id_order)) || [],
    ngayTao: dt(o.ngay_tao) || new Date(),
    ngayCapNhat: dt(o.ngay_cap_nhat) || new Date(),
  }));
  if (orders.length) await Order.insertMany(orders);

  const revRows = await q(pool, `SELECT * FROM [reviews]`);
  const reviews = revRows.map((r) => ({
    idReview: num(r.id_review),
    userId: num(r.id_user),
    productId: num(r.id_product),
    orderId: num(r.id_order),
    rating: num(r.rating),
    comment: r.comment ?? undefined,
    isVerifiedPurchase: Boolean(r.is_verified_purchase),
    isDeleted: Boolean(r.is_deleted),
    contentWarningLevel: r.content_warning_level || 'NONE',
    isHidden: Boolean(r.is_hidden),
    editCount: num(r.edit_count) ?? 0,
    staffReply: r.staff_reply ?? undefined,
    staffReplyUserId: r.id_staff_reply_user != null ? num(r.id_staff_reply_user) : undefined,
    staffReplyDate: dt(r.staff_reply_date) ?? undefined,
    ngayTao: dt(r.ngay_tao) || new Date(),
    ngayCapNhat: dt(r.ngay_cap_nhat) || new Date(),
  }));
  if (reviews.length) await Review.insertMany(reviews);

  const petRows = await q(pool, `SELECT * FROM [pet_profiles]`);
  const pets = petRows.map((p) => ({
    idPet: num(p.id_pet),
    userId: num(p.id_user),
    tenPet: p.ten_pet,
    loaiPet: p.loai_pet,
    giong: p.giong ?? undefined,
    tuoi: p.tuoi != null ? num(p.tuoi) : undefined,
    gioiTinh: p.gioi_tinh ?? undefined,
    canNang: p.can_nang != null ? num(p.can_nang) : undefined,
    anhPet: p.anh_pet ?? undefined,
    ngayTao: dt(p.ngay_tao) || new Date(),
    ngayCapNhat: dt(p.ngay_cap_nhat) || new Date(),
  }));
  if (pets.length) await PetProfile.insertMany(pets);

  const bkRows = await q(pool, `SELECT * FROM [service_bookings]`);
  const bookings = bkRows.map((b) => ({
    idBooking: num(b.id_booking),
    userId: b.id_user != null ? num(b.id_user) : undefined,
    hoTen: b.ho_ten,
    soDienThoai: b.so_dien_thoai,
    email: b.email,
    serviceType: b.service_type,
    ngayGioDat: dt(b.ngay_gio_dat),
    location: b.location,
    diaChi: b.dia_chi ?? undefined,
    ghiChu: b.ghi_chu ?? undefined,
    petIdSnapshot: b.pet_id_snapshot != null ? num(b.pet_id_snapshot) : undefined,
    petName: b.pet_name ?? undefined,
    bookingStatus: b.booking_status || 'PENDING',
    contactFailCount: num(b.contact_fail_count) ?? 0,
    giaDichVu: b.gia_dich_vu != null ? num(b.gia_dich_vu) : undefined,
    paymentStatus: b.payment_status || 'UNPAID',
    verificationToken: b.verification_token ?? undefined,
    isVerified: Boolean(b.is_verified),
    ngayTao: dt(b.ngay_tao) || new Date(),
    ngayCapNhat: dt(b.ngay_cap_nhat) || new Date(),
  }));
  if (bookings.length) await ServiceBooking.insertMany(bookings);

  const notifRowsRaw = await q(pool, `SELECT * FROM [notifications]`);
  const notifRows = notifRowsRaw.filter((n) => n.id_user != null);
  if (notifRowsRaw.length !== notifRows.length) {
    console.warn(
      `Skipped ${notifRowsRaw.length - notifRows.length} notifications without id_user (Mongo requires userId)`
    );
  }
  const notifs = notifRows.map((n) => ({
    idNotification: num(n.id_notification),
    userId: num(n.id_user),
    email: n.email,
    subject: n.subject,
    content: n.content,
    notificationType: n.notification_type,
    isSent: Boolean(n.is_sent),
    isRead: Boolean(n.is_read),
    sentAt: dt(n.sent_at) ?? undefined,
    createdAt: dt(n.created_at) || new Date(),
  }));
  if (notifs.length) await Notification.insertMany(notifs);

  const logRows = await q(pool, `SELECT * FROM [activity_logs]`);
  const logs = logRows.map((l) => ({
    idLog: num(l.id_log),
    userId: num(l.id_user),
    action: String(l.action),
    entityType: l.entity_type ?? '',
    entityId: num(l.entity_id),
    oldValue: l.old_value ?? undefined,
    newValue: l.new_value ?? undefined,
    timestamp: dt(l.timestamp) || new Date(),
  }));
  if (logs.length) await ActivityLog.insertMany(logs);

  const maxima = {
    user: Math.max(0, ...users.map((u) => u.idUser || 0)),
    category: Math.max(0, ...categories.map((c) => c.idCategory || 0)),
    brand: Math.max(0, ...brands.map((b) => b.idBrand || 0)),
    product: Math.max(0, ...products.map((p) => p.idProduct || 0)),
    cart: Math.max(0, ...carts.map((c) => c.idCart || 0)),
    cartItem: Math.max(0, ...[...itemsByCart.values()].flat().map((i) => i.cartItemId || 0)),
    wishlist: Math.max(0, ...wishlists.map((w) => w.idWishlist || 0)),
    voucher: Math.max(0, ...vouchers.map((v) => v.idVoucher || 0)),
    order: Math.max(0, ...orders.map((o) => o.idOrder || 0)),
    orderItem: Math.max(0, ...[...oiByOrder.values()].flat().map((i) => i.orderItemId || 0)),
    review: Math.max(0, ...reviews.map((r) => r.idReview || 0)),
    pet: Math.max(0, ...pets.map((p) => p.idPet || 0)),
    booking: Math.max(0, ...bookings.map((b) => b.idBooking || 0)),
    notification: Math.max(0, ...notifs.map((n) => n.idNotification || 0)),
    activityLog: Math.max(0, ...logs.map((l) => l.idLog || 0)),
  };

  for (const [name, v] of Object.entries(maxima)) {
    await seedCounter(name, v);
  }

  console.log('\n--- Row counts (SQL Server vs Mongo) ---');
  const tables = [
    ['users', User],
    ['categories', Category],
    ['brands', Brand],
    ['products', Product],
    ['carts', Cart],
    ['wishlists', Wishlist],
    ['vouchers', Voucher],
    ['orders', Order],
    ['reviews', Review],
    ['pet_profiles', PetProfile],
    ['service_bookings', ServiceBooking],
    ['notifications', Notification],
    ['activity_logs', ActivityLog],
  ];
  for (const [t, Model] of tables) {
    const rows = await q(pool, `SELECT COUNT(*) AS n FROM [${t}]`);
    const n = rows[0]?.n ?? 0;
    const m = await Model.countDocuments();
    const ok = Number(n) === m ? 'OK' : 'MISMATCH';
    console.log(`${t}: sqlserver=${n} mongo=${m} ${ok}`);
  }

  await pool.close();
  await mongoose.disconnect();
  console.log('\nMigration finished.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
