import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import session from 'express-session';
import rateLimit from 'express-rate-limit';
import path from 'path';
import passport from './config/passport.js';
import { config } from './config/env.js';
import { ok, fail } from './utils/apiResponse.js';
import { authenticate, requireRoles } from './middlewares/auth.js';
import { errorHandler, asyncHandler } from './middlewares/errorHandler.js';
import * as authService from './services/authService.js';
import * as userService from './services/userService.js';
import * as catalogService from './services/catalogService.js';
import * as productService from './services/productService.js';
import * as cartService from './services/cartService.js';
import * as orderService from './services/orderService.js';
import * as wishlistService from './services/wishlistService.js';
import * as voucherService from './services/voucherService.js';
import * as reviewService from './services/reviewService.js';
import * as notificationService from './services/notificationService.js';
import * as petService from './services/petService.js';
import * as bookingService from './services/bookingService.js';
import * as analyticsService from './services/analyticsService.js';
import * as activityLogService from './services/activityLogService.js';
import * as excelService from './services/excelService.js';
import * as chatbotService from './services/chatbotService.js';
import * as invoiceService from './services/invoiceService.js';
import { uploadAvatar, uploadPetAvatar, uploadExcel, validateImageFile } from './middlewares/upload.js';
import * as captcha from './services/captchaService.js';

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.set('trust proxy', 1);
app.use(
  cors({
    origin: [
      'http://localhost:8080',
      'http://localhost:3000',
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5175',
    ],
    credentials: true,
    exposedHeaders: ['Authorization'],
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 3600000 },
  })
);
app.use(passport.initialize());
app.use(passport.session());
app.use('/uploads', express.static(path.resolve('uploads')));

const loginLimiter = rateLimit({ windowMs: 60_000, max: 30 });
app.use('/api/auth/login', loginLimiter);

function bad(res, e) {
  return res.status(400).json(fail(e.message));
}

app.get('/', (_req, res) => {
  res.json({
    name: 'PawVerse API',
    health: '/health',
    hint: 'Đây là backend REST; frontend thường chạy riêng (vd. Vite :5173).',
  });
});

app.get('/health', (_req, res) => res.json({ ok: true }));

app.get('/api/auth/test', (_req, res) => res.send('Auth API is working!'));

app.post(
  '/api/auth/register',
  asyncHandler(async (req, res) => {
    try {
      const data = await authService.register(req.body);
      return res.json(ok(data, 'Đăng ký thành công'));
    } catch (e) {
      return bad(res, e);
    }
  })
);

app.get('/api/auth/captcha', (_req, res) => {
  const ch = captcha.generateChallenge();
  return res.json(ok({ captchaToken: ch.captchaToken, captchaQuestion: ch.question }));
});

app.post(
  '/api/auth/login',
  asyncHandler(async (req, res) => {
    try {
      const data = await authService.login(req.body);
      if (data.requiresCaptcha) {
        return res.json(ok(data, 'captcha_required'));
      }
      return res.json(ok(data, 'Đăng nhập thành công'));
    } catch (e) {
      const msg = e.message || '';
      if (msg.includes('|captcha|')) {
        const [errMsg, rest] = msg.split('|captcha|');
        const [tok, question] = (rest || '').split('|', 2);
        return res.status(400).json({
          success: false,
          message: errMsg,
          data: {
            requiresCaptcha: true,
            captchaToken: tok || null,
            captchaQuestion: question || null,
          },
        });
      }
      return bad(res, e);
    }
  })
);

app.post(
  '/api/auth/forgot-password',
  asyncHandler(async (req, res) => {
    try {
      await authService.requestPasswordReset(req.body);
      return res.json(ok(null, 'OTP đã được gửi đến email của bạn'));
    } catch (e) {
      return bad(res, e);
    }
  })
);

app.post(
  '/api/auth/reset-password/:email',
  asyncHandler(async (req, res) => {
    try {
      await authService.confirmPasswordReset(req.params.email, req.body);
      return res.json(ok(null, 'Đặt lại mật khẩu thành công'));
    } catch (e) {
      return bad(res, e);
    }
  })
);

app.post(
  '/api/auth/refresh',
  asyncHandler(async (req, res) => {
    try {
      const data = await authService.refreshToken(req.body.refreshToken);
      return res.json(ok(data, 'Refresh token thành công'));
    } catch (e) {
      return bad(res, e);
    }
  })
);

app.post(
  '/api/auth/logout',
  authenticate,
  asyncHandler(async (req, res) => {
    try {
      await authService.logout(req.auth.userId);
      return res.json(ok(null, 'Đăng xuất thành công'));
    } catch (e) {
      return bad(res, e);
    }
  })
);

app.get(
  '/api/auth/me',
  authenticate,
  asyncHandler(async (req, res) => {
    try {
      const user = await userService.getUserProfile(req.auth.userId);
      return res.json(ok(user));
    } catch (e) {
      return bad(res, e);
    }
  })
);

app.post(
  '/api/auth/change-password',
  authenticate,
  asyncHandler(async (req, res) => {
    try {
      await userService.changePassword(req.auth.userId, req.body);
      return res.json(ok(null, 'Đổi mật khẩu thành công'));
    } catch (e) {
      return bad(res, e);
    }
  })
);

app.post(
  '/api/auth/email/send-verification',
  authenticate,
  asyncHandler(async (req, res) => {
    try {
      await authService.sendEmailVerification(req.auth.userId);
      return res.json(ok(null, 'Mã xác thực đã được gửi đến email của bạn'));
    } catch (e) {
      return bad(res, e);
    }
  })
);

app.post(
  '/api/auth/email/confirm-verification',
  authenticate,
  asyncHandler(async (req, res) => {
    try {
      await authService.confirmEmailVerification(req.auth.userId, req.body.otp);
      return res.json(
        ok(
          null,
          'Xác thực email thành công! Bạn sẽ nhận được phiếu giảm giá cho lần mua đầu tiên.'
        )
      );
    } catch (e) {
      return bad(res, e);
    }
  })
);

function oauthRedirectSuccess(req, res) {
  const user = req.user;
  const token = authService.mintTokenForUser(user);
  const target = `${config.frontendUrl}/oauth2/redirect?token=${encodeURIComponent(token)}`;
  res.redirect(target);
}

function oauthRedirectFailure(_req, res) {
  const err = 'oauth_failed';
  res.redirect(`${config.frontendUrl}/login?oauth_error=${encodeURIComponent(err)}`);
}

function oauthConfigured(provider) {
  if (provider === 'google') return !!config.google?.clientID;
  if (provider === 'github') return !!config.github?.clientID;
  if (provider === 'discord') return !!config.discord?.clientID;
  return false;
}

const providers = ['google', 'github', 'discord'];
for (const p of providers) {
  app.get(
    `/oauth2/authorization/${p}`,
    (req, res, next) => {
      if (!oauthConfigured(p)) {
        return res
          .status(501)
          .json(
            fail(
              `OAuth provider \"${p}\" chưa được cấu hình. Vui lòng set ${
                p.toUpperCase()
              }_CLIENT_ID và ${p.toUpperCase()}_CLIENT_SECRET trong backend-node/.env`
            )
          );
      }
      return next();
    },
    passport.authenticate(p, { scope: p === 'google' ? ['profile', 'email'] : undefined })
  );
  app.get(
    `/login/oauth2/code/${p}`,
    (req, res, next) => {
      if (!oauthConfigured(p)) {
        return res
          .status(501)
          .json(
            fail(
              `OAuth provider \"${p}\" chưa được cấu hình. Vui lòng set ${
                p.toUpperCase()
              }_CLIENT_ID và ${p.toUpperCase()}_CLIENT_SECRET trong backend-node/.env`
            )
          );
      }
      return next();
    },
    passport.authenticate(p, { failureRedirect: '/oauth2/failure' }),
    oauthRedirectSuccess
  );
}

app.get('/oauth2/failure', oauthRedirectFailure);

app.get('/api/public/categories', asyncHandler(async (_req, res) => {
  const data = await catalogService.getActiveCategories();
  return res.json(ok(data));
}));

app.get(
  '/api/admin/categories',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (_req, res) => {
    const data = await catalogService.getAllCategories();
    return res.json(ok(data));
  })
);

app.get('/api/public/categories/:id', asyncHandler(async (req, res) => {
  const data = await catalogService.getCategoryById(Number(req.params.id));
  return res.json(ok(data));
}));

app.post(
  '/api/admin/categories',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await catalogService.createCategory(req.body);
    return res.json(ok(data, 'Tạo category thành công'));
  })
);

app.put(
  '/api/admin/categories/:id',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await catalogService.updateCategory(Number(req.params.id), req.body);
    return res.json(ok(data, 'Cập nhật category thành công'));
  })
);

app.delete(
  '/api/admin/categories/:id',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    await catalogService.deleteCategory(Number(req.params.id));
    return res.json(ok(null, 'Xóa category thành công'));
  })
);

app.get('/api/public/brands', asyncHandler(async (_req, res) => {
  const data = await catalogService.getActiveBrands();
  return res.json(ok(data));
}));

app.get(
  '/api/admin/brands',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (_req, res) => {
    const data = await catalogService.getAllBrands();
    return res.json(ok(data));
  })
);

app.get('/api/public/brands/:id', asyncHandler(async (req, res) => {
  const data = await catalogService.getBrandById(Number(req.params.id));
  return res.json(ok(data));
}));

app.post(
  '/api/admin/brands',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await catalogService.createBrand(req.body);
    return res.json(ok(data, 'Tạo brand thành công'));
  })
);

app.put(
  '/api/admin/brands/:id',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await catalogService.updateBrand(Number(req.params.id), req.body);
    return res.json(ok(data, 'Cập nhật brand thành công'));
  })
);

app.delete(
  '/api/admin/brands/:id',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    await catalogService.deleteBrand(Number(req.params.id));
    return res.json(ok(null, 'Xóa brand thành công'));
  })
);

app.get('/api/public/products', asyncHandler(async (req, res) => {
  const data = await productService.searchProducts(req.query);
  return res.json(ok(data));
}));

app.get('/api/public/products/featured', asyncHandler(async (_req, res) => {
  const data = await productService.getFeaturedProducts();
  return res.json(ok(data));
}));

app.get('/api/public/products/top-selling', asyncHandler(async (req, res) => {
  const data = await productService.getTopSellingProducts(Number(req.query.limit || 10));
  return res.json(ok(data));
}));

app.get('/api/public/products/category/:categoryId', asyncHandler(async (req, res) => {
  const q = { ...req.query, categoryId: req.params.categoryId };
  const data = await productService.searchProducts(q);
  return res.json(ok(data));
}));

app.get('/api/public/products/brand/:brandId', asyncHandler(async (req, res) => {
  const q = { ...req.query, brandId: req.params.brandId };
  const data = await productService.searchProducts(q);
  return res.json(ok(data));
}));

app.get('/api/public/products/:id', asyncHandler(async (req, res) => {
  const data = await productService.getProductById(Number(req.params.id));
  return res.json(ok(data));
}));

app.get(
  '/api/admin/products',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await productService.searchProductsForAdmin(req.query);
    return res.json(ok(data));
  })
);

app.post(
  '/api/admin/products',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await productService.createProduct(req.body);
    return res.json(ok(data, 'Tạo sản phẩm thành công'));
  })
);

app.put(
  '/api/admin/products/:id',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await productService.updateProduct(Number(req.params.id), req.body);
    return res.json(ok(data, 'Cập nhật sản phẩm thành công'));
  })
);

app.delete(
  '/api/admin/products/:id',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    await productService.deleteProduct(Number(req.params.id));
    return res.json(ok(null, 'Xóa sản phẩm thành công'));
  })
);

app.get(
  '/api/admin/products/import/template',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  asyncHandler(async (_req, res) => {
    const buf = await excelService.generateImportTemplate();
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="mau-import-san-pham.xlsx"');
    return res.send(buf);
  })
);

app.post(
  '/api/admin/products/import/preview',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  uploadExcel.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json(fail('File required'));
    const data = await excelService.parseImportPreview(req.file.path);
    if (data.globalErrors?.length) {
      return res.json(
        ok({
          ...data,
          validRows: 0,
          invalidRows: 0,
          newProducts: 0,
          existingProducts: 0,
        })
      );
    }
    const stats = await catalogService.validateProductImportRows(data.rows);
    return res.json(
      ok({
        ...data,
        validRows: stats.validRows,
        invalidRows: stats.invalidRows,
        newProducts: stats.validRows,
        existingProducts: 0,
      })
    );
  })
);

app.post(
  '/api/admin/products/import/confirm',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  uploadExcel.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json(fail('File required'));
    const preview = await excelService.parseImportPreview(req.file.path);
    if (preview.globalErrors?.length) {
      return res.status(400).json(fail(preview.globalErrors.join('; ')));
    }
    const stats = await catalogService.validateProductImportRows(preview.rows);
    if (stats.validRows === 0) {
      const detail =
        preview.totalRows === 0
          ? 'File không có dòng dữ liệu.'
          : 'Không có dòng nào hợp lệ. Tên danh mục và thương hiệu phải trùng khớp với dữ liệu trong hệ thống (xem bảng preview).';
      return res.status(400).json(fail(detail));
    }
    let created = 0;
    for (const row of preview.rows) {
      if (!row.valid || !row.tenProduct) continue;
      const [cat, br] = await Promise.all([
        catalogService.findCategoryByName(row.danhMuc),
        catalogService.findBrandByName(row.thuongHieu),
      ]);
      if (!cat || !br) {
        return res
          .status(400)
          .json(fail('Một hoặc nhiều dòng không còn khớp danh mục/thương hiệu. Vui lòng xem trước và import lại.'));
      }
      await productService.createProduct({
        tenProduct: row.tenProduct,
        moTa: row.moTa || '-',
        giaBan: row.giaBan,
        giaGoc: row.giaGoc,
        soLuongTonKho: row.soLuongTonKho,
        categoryId: cat.idCategory,
        brandId: br.idBrand,
        isFeatured: false,
        imageUrls: row.imageUrls || [],
      });
      created += 1;
    }
    if (created === 0) {
      return res.status(400).json(fail('Không tạo được sản phẩm nào. Kiểm tra dữ liệu hoặc thử lại.'));
    }
    const msg = `Import thành công: ${created} sản phẩm mới, 0 sản phẩm cập nhật`;
    return res.json(
      ok(
        {
          ...preview,
          validRows: stats.validRows,
          invalidRows: stats.invalidRows,
          newProducts: created,
          existingProducts: 0,
        },
        msg
      )
    );
  })
);

app.get(
  '/api/user/profile',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const user = await userService.getUserProfile(req.auth.userId);
    return res.json(ok(user));
  })
);

app.put(
  '/api/user/profile',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await userService.updateProfile(req.auth.userId, req.body);
    return res.json(ok(data, 'Cập nhật thông tin thành công'));
  })
);

app.put(
  '/api/user/change-password',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    await userService.changePassword(req.auth.userId, req.body);
    return res.json(ok(null, 'Đổi mật khẩu thành công'));
  })
);

app.post(
  '/api/user/avatar',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  uploadAvatar.single('avatar'),
  asyncHandler(async (req, res) => {
    try {
      validateImageFile(req.file);
      const url = await userService.uploadAvatar(req.auth.userId, req.file);
      return res.json(ok(url, 'Tải ảnh đại diện thành công'));
    } catch (e) {
      return bad(res, e);
    }
  })
);

app.delete(
  '/api/user/avatar',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    await userService.deleteAvatar(req.auth.userId);
    return res.json(ok(null, 'Xóa ảnh đại diện thành công'));
  })
);

app.get(
  '/api/user/cart',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await cartService.getCart(req.auth.userId);
    return res.json(ok(data));
  })
);

app.post(
  '/api/user/cart/add',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await cartService.addToCart(req.auth.userId, req.body);
    return res.json(ok(data, 'Đã thêm vào giỏ hàng'));
  })
);

app.put(
  '/api/user/cart/items/:cartItemId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await cartService.updateCartItem(
      req.auth.userId,
      Number(req.params.cartItemId),
      req.body
    );
    return res.json(ok(data, 'Cập nhật giỏ hàng thành công'));
  })
);

app.delete(
  '/api/user/cart/items/:cartItemId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    const data = await cartService.removeCartItem(req.auth.userId, Number(req.params.cartItemId));
    return res.json(ok(data, 'Đã xóa khỏi giỏ hàng'));
  })
);

app.delete(
  '/api/user/cart/clear',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  asyncHandler(async (req, res) => {
    await cartService.clearCart(req.auth.userId);
    return res.json(ok(null, 'Đã xóa toàn bộ giỏ hàng'));
  })
);

const wl = (fn) =>
  asyncHandler(async (req, res) => {
    try {
      return await fn(req, res);
    } catch (e) {
      return bad(res, e);
    }
  });

app.post(
  '/api/user/wishlist',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await wishlistService.addToWishlist(req.auth.userId, req.body);
    return res.json(ok(data, 'Đã thêm vào danh sách yêu thích'));
  })
);

app.post(
  '/api/user/wishlist/add',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await wishlistService.addToWishlist(req.auth.userId, req.body);
    return res.json(ok(data, 'Đã thêm vào danh sách yêu thích'));
  })
);

app.get(
  '/api/user/wishlist',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await wishlistService.getUserWishlist(req.auth.userId);
    return res.json(ok(data));
  })
);

app.delete(
  '/api/user/wishlist/:wishlistId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    await wishlistService.removeFromWishlist(Number(req.params.wishlistId), req.auth.userId);
    return res.json(ok(null, 'Đã xóa khỏi danh sách yêu thích'));
  })
);

app.delete(
  '/api/user/wishlist/items/:wishlistId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    await wishlistService.removeFromWishlist(Number(req.params.wishlistId), req.auth.userId);
    return res.json(ok(null, 'Đã xóa khỏi danh sách yêu thích'));
  })
);

app.delete(
  '/api/user/wishlist/product/:productId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    await wishlistService.removeProductFromWishlist(req.auth.userId, Number(req.params.productId));
    return res.json(ok(null, 'Đã xóa khỏi danh sách yêu thích'));
  })
);

app.get(
  '/api/user/wishlist/check/:productId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await wishlistService.isInWishlist(req.auth.userId, Number(req.params.productId));
    return res.json(ok(data));
  })
);

app.post(
  '/api/user/orders',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await orderService.createOrder(req.auth.userId, req.body);
    return res.json(ok(data, 'Đặt hàng thành công'));
  })
);

app.get(
  '/api/user/orders/:orderId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await orderService.getOrderById(Number(req.params.orderId), req.auth.userId);
    return res.json(ok(data));
  })
);

app.get(
  '/api/user/orders',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await orderService.getUserOrders(
      req.auth.userId,
      req.query.status,
      Number(req.query.page || 0),
      Number(req.query.size || 10)
    );
    return res.json(ok(data));
  })
);

app.get(
  '/api/admin/orders/:orderId',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await orderService.getOrderByIdForAdmin(Number(req.params.orderId));
    return res.json(ok(data));
  })
);

app.get(
  '/api/admin/orders',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await orderService.getAllOrders(
      req.query.status,
      Number(req.query.page || 0),
      Number(req.query.size || 10)
    );
    return res.json(ok(data));
  })
);

app.put(
  '/api/admin/orders/:orderId/status',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await orderService.updateOrderStatus(Number(req.params.orderId), req.body);
    return res.json(ok(data, 'Cập nhật trạng thái thành công'));
  })
);

app.get(
  '/api/user/orders/:orderId/invoice',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const order = await orderService.getOrderById(Number(req.params.orderId), req.auth.userId);
    const pdf = await invoiceService.generateInvoice(order);
    const name = `hoadon-${order.orderNumber || req.params.orderId}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=\"${name}\"`);
    return res.send(pdf);
  })
);

app.get(
  '/api/admin/orders/:orderId/invoice',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const order = await orderService.getOrderByIdForAdmin(Number(req.params.orderId));
    const pdf = await invoiceService.generateInvoice(order);
    const name = `hoadon-${order.orderNumber || req.params.orderId}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=\"${name}\"`);
    return res.send(pdf);
  })
);

app.put(
  '/api/user/orders/:orderId/cancel',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    await orderService.cancelOrder(Number(req.params.orderId), req.auth.userId);
    return res.json(ok(null, 'Hủy đơn hàng thành công'));
  })
);

app.post(
  '/api/user/coupons/apply',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const code = req.body.code;
    if (!code?.trim()) return res.status(400).json(fail('Vui lòng nhập mã giảm giá'));
    const data = await voucherService.validateVoucher(code.trim().toUpperCase());
    return res.json(ok(data, 'Mã giảm giá hợp lệ'));
  })
);

app.get(
  '/api/staff/vouchers',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await voucherService.getAllVouchers(
      Number(req.query.page || 0),
      Number(req.query.size || 20)
    );
    return res.json(ok(data));
  })
);

app.get(
  '/api/staff/vouchers/:id',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await voucherService.getVoucherById(Number(req.params.id));
    return res.json(ok(data));
  })
);

app.post(
  '/api/staff/vouchers',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await voucherService.createVoucher(req.body);
    return res.json(ok(data, 'Tạo voucher thành công'));
  })
);

app.put(
  '/api/staff/vouchers/:id',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await voucherService.updateVoucher(Number(req.params.id), req.body);
    return res.json(ok(data, 'Cập nhật voucher thành công'));
  })
);

app.put(
  '/api/staff/vouchers/:id/toggle-active',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    await voucherService.toggleVoucherActive(Number(req.params.id));
    return res.json(ok(null, 'Đã thay đổi trạng thái voucher'));
  })
);

app.delete(
  '/api/staff/vouchers/:id',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    await voucherService.deleteVoucher(Number(req.params.id));
    return res.json(ok(null, 'Đã xóa voucher'));
  })
);

app.post(
  '/api/user/reviews',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await reviewService.createReview(req.auth.userId, req.body);
    return res.json(ok(data, 'Đánh giá thành công'));
  })
);

app.put(
  '/api/user/reviews/:reviewId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await reviewService.updateReview(
      Number(req.params.reviewId),
      req.auth.userId,
      req.body
    );
    return res.json(ok(data, 'Cập nhật đánh giá thành công'));
  })
);

app.delete(
  '/api/user/reviews/:reviewId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    await reviewService.deleteReview(Number(req.params.reviewId), req.auth.userId);
    return res.json(ok(null, 'Xóa đánh giá thành công'));
  })
);

app.get(
  '/api/public/products/:productId/reviews',
  wl(async (req, res) => {
    const data = await reviewService.getProductReviews(
      Number(req.params.productId),
      req.query.rating != null ? Number(req.query.rating) : null,
      Number(req.query.page || 0),
      Number(req.query.size || 10)
    );
    return res.json(ok(data));
  })
);

app.get(
  '/api/public/products/:productId/reviews/stats',
  wl(async (req, res) => {
    const data = await reviewService.getRatingDistribution(Number(req.params.productId));
    return res.json(ok(data));
  })
);

app.get(
  '/api/user/reviews/can-review/:productId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await reviewService.canUserReviewProduct(
      req.auth.userId,
      Number(req.params.productId)
    );
    return res.json(ok(data));
  })
);

app.get(
  '/api/user/reviews',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await reviewService.getUserReviews(
      req.auth.userId,
      Number(req.query.page || 0),
      Number(req.query.size || 10)
    );
    return res.json(ok(data));
  })
);

app.post(
  '/api/staff/reviews/:reviewId/reply',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await reviewService.addStaffReply(
      Number(req.params.reviewId),
      req.auth.userId,
      req.body
    );
    return res.json(ok(data, 'Phản hồi thành công'));
  })
);

app.get(
  '/api/user/notifications',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await notificationService.getUserNotifications(
      req.auth.userId,
      Number(req.query.page || 0),
      Number(req.query.size || 10)
    );
    return res.json(ok(data));
  })
);

app.get(
  '/api/user/notifications/unread-count',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const c = await notificationService.getUnreadCount(req.auth.userId);
    return res.json(ok({ count: c }));
  })
);

app.put(
  '/api/user/notifications/mark-all-read',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    await notificationService.markAllAsRead(req.auth.userId);
    return res.json(ok(null, 'Đã đánh dấu tất cả đã đọc'));
  })
);

app.put(
  '/api/user/notifications/:id/mark-read',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    await notificationService.markAsRead(Number(req.params.id), req.auth.userId);
    return res.json(ok(null, 'Success'));
  })
);

app.get(
  '/api/user/pets',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await petService.getMyPets(req.auth.userId);
    return res.json(ok(data));
  })
);

app.get(
  '/api/user/pets/:petId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await petService.getPetById(req.auth.userId, Number(req.params.petId));
    return res.json(ok(data));
  })
);

app.post(
  '/api/user/pets',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await petService.createPet(req.auth.userId, req.body);
    return res.json(ok(data));
  })
);

app.put(
  '/api/user/pets/:petId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await petService.updatePet(req.auth.userId, Number(req.params.petId), req.body);
    return res.json(ok(data));
  })
);

app.delete(
  '/api/user/pets/:petId',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    await petService.deletePet(req.auth.userId, Number(req.params.petId));
    return res.json(ok(null, 'Đã xóa'));
  })
);

app.post(
  '/api/user/pets/:petId/avatar',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  uploadPetAvatar.single('avatar'),
  wl(async (req, res) => {
    validateImageFile(req.file);
    const url = await petService.uploadPetAvatar(req.auth.userId, Number(req.params.petId), req.file);
    return res.json(ok(url, 'OK'));
  })
);

app.delete(
  '/api/user/pets/:petId/avatar',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    await petService.deletePetAvatar(req.auth.userId, Number(req.params.petId));
    return res.json(ok(null, 'OK'));
  })
);

app.post(
  '/api/user/bookings',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await bookingService.createBooking(req.auth.userId, req.body);
    return res.json(ok(data));
  })
);

app.get(
  '/api/user/bookings',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await bookingService.getMyBookings(req.auth.userId);
    return res.json(ok(data));
  })
);

app.put(
  '/api/user/bookings/:bookingId/cancel',
  authenticate,
  requireRoles('USER', 'ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await bookingService.cancelBooking(req.auth.userId, Number(req.params.bookingId));
    return res.json(ok(data));
  })
);

app.get(
  '/api/staff/bookings',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await bookingService.getAllBookings(
      req.query.status,
      req.query.serviceType,
      req.query.search
    );
    return res.json(ok(data));
  })
);

app.get(
  '/api/staff/bookings/stats',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await bookingService.getBookingStats();
    return res.json(ok(data));
  })
);

app.put(
  '/api/staff/bookings/:bookingId/status',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const st = req.body.status;
    if (!st?.trim()) return res.status(400).json(fail('Trạng thái không được để trống'));
    const data = await bookingService.updateBookingStatus(Number(req.params.bookingId), st);
    return res.json(ok(data));
  })
);

app.get(
  '/api/staff/bookings/:bookingId',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await bookingService.getBookingById(Number(req.params.bookingId));
    return res.json(ok(data));
  })
);

app.get(
  '/api/admin/users',
  authenticate,
  requireRoles('ADMIN'),
  wl(async (req, res) => {
    const data = await userService.getAllUsers(
      req.query.search,
      req.query.role,
      req.query.status,
      Number(req.query.page || 0),
      Number(req.query.size || 10)
    );
    return res.json(ok(data));
  })
);

app.get(
  '/api/admin/users/stats',
  authenticate,
  requireRoles('ADMIN'),
  wl(async (req, res) => {
    const data = await userService.getUserStats();
    return res.json(ok(data));
  })
);

app.get(
  '/api/admin/users/:id',
  authenticate,
  requireRoles('ADMIN'),
  wl(async (req, res) => {
    const data = await userService.getUserProfile(Number(req.params.id));
    return res.json(ok(data));
  })
);

app.put(
  '/api/admin/users/:id/role',
  authenticate,
  requireRoles('ADMIN'),
  wl(async (req, res) => {
    const data = await userService.updateUserRole(Number(req.params.id), req.body.role);
    return res.json(ok(data, 'Cập nhật vai trò thành công'));
  })
);

app.put(
  '/api/admin/users/:id/lock',
  authenticate,
  requireRoles('ADMIN'),
  wl(async (req, res) => {
    await userService.lockUser(Number(req.params.id), req.body);
    return res.json(ok(null, 'Khóa tài khoản thành công'));
  })
);

app.put(
  '/api/admin/users/:id/unlock',
  authenticate,
  requireRoles('ADMIN'),
  wl(async (req, res) => {
    await userService.unlockUser(Number(req.params.id));
    return res.json(ok(null, 'Mở khóa tài khoản thành công'));
  })
);

app.put(
  '/api/admin/users/:id/toggle-status',
  authenticate,
  requireRoles('ADMIN'),
  wl(async (req, res) => {
    await userService.toggleUserStatus(Number(req.params.id));
    return res.json(ok(null, 'Cập nhật trạng thái thành công'));
  })
);

app.delete(
  '/api/admin/users/:id',
  authenticate,
  requireRoles('ADMIN'),
  wl(async (req, res) => {
    await userService.deleteUser(Number(req.params.id));
    return res.json(ok(null, 'Xóa người dùng thành công'));
  })
);

app.get(
  '/api/admin/analytics/dashboard',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await analyticsService.getDashboardStats();
    return res.json(ok(data));
  })
);

app.get(
  '/api/admin/analytics/revenue',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await analyticsService.getRevenueByPeriod(
      req.query.period || 'MONTH',
      req.query.startDate,
      req.query.endDate
    );
    return res.json(ok(data));
  })
);

app.get(
  '/api/admin/analytics/top-products',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await analyticsService.getTopSellingAnalytics(Number(req.query.limit || 10));
    return res.json(ok(data));
  })
);

app.get(
  '/api/admin/analytics/export/columns',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const data = await excelService.getExportColumns();
    return res.json(ok(data));
  })
);

app.post(
  '/api/admin/analytics/export',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const buf = await excelService.exportReport(req.body);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=\"bao-cao-${(req.body.reportType || 'report').toLowerCase()}.xlsx\"`
    );
    return res.send(buf);
  })
);

app.get(
  '/api/admin/activity-logs',
  authenticate,
  requireRoles('ADMIN', 'STAFF'),
  wl(async (req, res) => {
    const page = Number(req.query.page || 0);
    const size = Number(req.query.size || 20);
    const pageable = { page, size };
    let data;
    if (req.query.action?.trim()) {
      data = await activityLogService.getLogsByAction(req.query.action.toUpperCase(), pageable);
    } else if (req.query.userId != null) {
      data = await activityLogService.getLogsByUser(Number(req.query.userId), pageable);
    } else if (req.query.entityType?.trim()) {
      data = await activityLogService.getLogsByEntityType(req.query.entityType, pageable);
    } else {
      data = await activityLogService.getAllLogs(pageable);
    }
    return res.json(ok(data));
  })
);

app.post(
  '/api/public/chatbot/send-message',
  wl(async (req, res) => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip;
    const rl = chatbotService.checkRateLimit(ip);
    if (rl) return res.status(429).json(fail(rl));
    const msg = (req.body.message || '').trim();
    if (msg.length > 500) return res.status(400).json(fail('Tin nhắn không được vượt quá 500 ký tự'));
    try {
      const text = await chatbotService.sendMessage(msg, req.body.conversationId);
      return res.json(
        ok({ response: text, conversationId: req.body.conversationId }, 'Success')
      );
    } catch (e) {
      return res
        .status(500)
        .json(fail('Đã xảy ra lỗi khi kết nối chatbot. Vui lòng thử lại sau.'));
    }
  })
);

app.use(errorHandler);

export default app;
