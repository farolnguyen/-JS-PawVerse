import Order from '../models/Order.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { toIso } from '../utils/dates.js';

function sumRevenue(orders) {
  return orders.reduce((s, o) => s + (o.tongTienCuoiCung || 0), 0);
}

export async function getDashboardStats() {
  const [
    totalOrders,
    totalUsers,
    totalProducts,
    pendingOrders,
    confirmedOrders,
    shippingOrders,
    deliveredOrders,
    cancelledOrders,
  ] = await Promise.all([
    Order.countDocuments(),
    User.countDocuments(),
    Product.countDocuments(),
    Order.countDocuments({ trangThaiOrder: 'PENDING' }),
    Order.countDocuments({ trangThaiOrder: 'CONFIRMED' }),
    Order.countDocuments({ trangThaiOrder: 'SHIPPING' }),
    Order.countDocuments({ trangThaiOrder: 'DELIVERED' }),
    Order.countDocuments({ trangThaiOrder: 'CANCELLED' }),
  ]);

  const paidOrders = await Order.find({
    trangThaiOrder: { $in: ['DELIVERED', 'SHIPPING', 'CONFIRMED'] },
  }).lean();
  const totalRevenue = sumRevenue(paidOrders);
  const lowStockProducts = await Product.countDocuments({ soLuongTonKho: { $lt: 10 } });

  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  const revenueLast7Days = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const d0 = new Date(day.getFullYear(), day.getMonth(), day.getDate());
    const d1 = new Date(d0.getTime() + 86400000);
    const daysOrders = await Order.find({
      ngayDatHang: { $gte: d0, $lt: d1 },
      trangThaiOrder: { $ne: 'CANCELLED' },
    }).lean();
    const period = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`;
    revenueLast7Days.push({
      period,
      revenue: sumRevenue(daysOrders),
      orderCount: daysOrders.length,
    });
  }

  const topRows = await Product.find({ isEnabled: true })
    .sort({ soLuongDaBan: -1 })
    .limit(5)
    .lean();
  const topProducts = topRows.map((p) => {
    const img = p.productImages?.find((x) => x.isThumbnail) || p.productImages?.[0];
    const rev = (p.giaBan || 0) * (p.soLuongDaBan || 0);
    return {
      productId: p.idProduct,
      productName: p.tenProduct,
      imageUrl: img?.imageUrl ?? null,
      totalSold: p.soLuongDaBan || 0,
      revenue: rev,
    };
  });

  const categories = await Category.find({ trangThai: 'Hoạt động' }).lean();
  const categoryStats = [];
  for (const c of categories) {
    const prods = await Product.find({ categoryId: c.idCategory }).lean();
    const productCount = prods.length;
    let revenue = 0;
    for (const p of prods) {
      revenue += (p.giaBan || 0) * (p.soLuongDaBan || 0);
    }
    categoryStats.push({
      categoryId: c.idCategory,
      categoryName: c.tenCategory,
      productCount,
      revenue,
    });
  }

  const recent = await Order.find().sort({ ngayDatHang: -1 }).limit(5).lean();
  const recentOrders = recent.map((o) => ({
    orderId: o.idOrder,
    orderNumber: o.maOrder,
    customerName: o.hoTen,
    finalAmount: o.tongTienCuoiCung,
    orderStatus: o.trangThaiOrder,
    ngayTao: o.ngayTao ? toIso(o.ngayTao) : null,
  }));

  return {
    totalOrders,
    totalUsers,
    totalProducts,
    totalRevenue,
    pendingOrders,
    processingOrders: confirmedOrders,
    shippingOrders,
    deliveredOrders,
    cancelledOrders,
    lowStockProducts,
    revenueLast7Days,
    topProducts,
    categoryStats,
    recentOrders,
  };
}

export async function getRevenueByPeriod(period, startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const orders = await Order.find({
    ngayDatHang: { $gte: start, $lte: end },
    trangThaiOrder: { $ne: 'CANCELLED' },
  }).lean();
  if (period === 'DAY') {
    const map = new Map();
    for (const o of orders) {
      const d = new Date(o.ngayDatHang);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const cur = map.get(key) || { revenue: 0, orderCount: 0 };
      cur.revenue += o.tongTienCuoiCung || 0;
      cur.orderCount += 1;
      map.set(key, cur);
    }
    return Array.from(map.entries()).map(([periodLabel, v]) => ({
      period: periodLabel,
      revenue: v.revenue,
      orderCount: v.orderCount,
    }));
  }
  return [
    {
      period: `${start.toISOString().slice(0, 10)}_${end.toISOString().slice(0, 10)}`,
      revenue: sumRevenue(orders),
      orderCount: orders.length,
    },
  ];
}

export async function getTopSellingAnalytics(limit) {
  const rows = await Product.find({ isEnabled: true })
    .sort({ soLuongDaBan: -1 })
    .limit(Number(limit) || 10)
    .lean();
  return rows.map((p) => {
    const img = p.productImages?.find((x) => x.isThumbnail) || p.productImages?.[0];
    return {
      productId: p.idProduct,
      productName: p.tenProduct,
      imageUrl: img?.imageUrl ?? null,
      totalSold: p.soLuongDaBan || 0,
      revenue: (p.giaBan || 0) * (p.soLuongDaBan || 0),
    };
  });
}
