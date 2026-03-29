import ExcelJS from 'exceljs';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Brand from '../models/Brand.js';
import { toIso } from '../utils/dates.js';

export const PRODUCT_COLUMNS = {
  idProduct: 'ID',
  tenProduct: 'Tên sản phẩm',
  categoryName: 'Danh mục',
  brandName: 'Thương hiệu',
  giaBan: 'Giá bán',
  giaGoc: 'Giá gốc',
  soLuongTonKho: 'Tồn kho',
  soLuongDaBan: 'Đã bán',
  revenue: 'Doanh thu ước tính',
  avgRating: 'Đánh giá TB',
  totalReviews: 'Số đánh giá',
  isEnabled: 'Trạng thái',
  isFeatured: 'Nổi bật',
  ngayTao: 'Ngày tạo',
};

export const ORDER_COLUMNS = {
  idOrder: 'ID',
  maOrder: 'Mã đơn hàng',
  customerName: 'Khách hàng',
  email: 'Email',
  soDienThoai: 'Số điện thoại',
  tongTienSanPham: 'Tổng tiền SP',
  phiVanChuyen: 'Phí vận chuyển',
  tienGiamGia: 'Giảm giá',
  tongTienCuoiCung: 'Tổng thanh toán',
  orderStatus: 'Trạng thái',
  paymentMethod: 'Phương thức TT',
  paymentStatus: 'TT thanh toán',
  diaChiGiaoHang: 'Địa chỉ',
  ngayTao: 'Ngày đặt',
};

export const CUSTOMER_COLUMNS = {
  idUser: 'ID',
  fullName: 'Họ tên',
  email: 'Email',
  soDienThoai: 'Số điện thoại',
  totalOrders: 'Số đơn hàng',
  totalSpent: 'Tổng chi tiêu',
  roleName: 'Vai trò',
  locked: 'Trạng thái',
};

export const REVENUE_COLUMNS = {
  period: 'Kỳ',
  revenue: 'Doanh thu',
  orderCount: 'Số đơn',
};

export async function getExportColumns() {
  return {
    PRODUCTS: PRODUCT_COLUMNS,
    ORDERS: ORDER_COLUMNS,
    CUSTOMERS: CUSTOMER_COLUMNS,
    REVENUE: REVENUE_COLUMNS,
  };
}

export async function generateImportTemplate() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Products');
  ws.addRow([
    'tenProduct',
    'moTa',
    'danhMuc',
    'thuongHieu',
    'giaBan',
    'giaGoc',
    'soLuongTonKho',
    'imageUrls',
  ]);
  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}

export async function parseImportPreview(filePath) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  const ws = wb.worksheets[0];
  const rows = [];
  let valid = 0;
  let invalid = 0;
  ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const r = {
      rowNumber: rowNumber - 1,
      tenProduct: row.getCell(1).text,
      moTa: row.getCell(2).text,
      danhMuc: row.getCell(3).text,
      thuongHieu: row.getCell(4).text,
      giaBan: Number(row.getCell(5).value) || 0,
      giaGoc: Number(row.getCell(6).value) || null,
      soLuongTonKho: Number(row.getCell(7).value) || 0,
      imageUrls: String(row.getCell(8).text || '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean),
      exists: false,
      existingProductId: null,
      existingProductName: null,
      existingStock: null,
      action: 'CREATE',
      valid: true,
      errors: [],
    };
    if (!r.tenProduct) {
      r.valid = false;
      r.errors.push('Thiếu tên');
    }
    if (r.valid) valid += 1;
    else invalid += 1;
    rows.push(r);
  });
  return {
    totalRows: rows.length,
    validRows: valid,
    invalidRows: invalid,
    newProducts: valid,
    existingProducts: 0,
    rows,
    globalErrors: [],
  };
}

export async function exportReport(request) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Report');
  const type = (request.reportType || 'PRODUCTS').toUpperCase();
  if (type === 'PRODUCTS') {
    const cols = request.columns?.length ? request.columns : Object.keys(PRODUCT_COLUMNS);
    ws.addRow(cols.map((c) => PRODUCT_COLUMNS[c] || c));
    const products = await Product.find().limit(request.limit === -1 ? 5000 : request.limit || 100).lean();
    for (const p of products) {
      const [cat, br] = await Promise.all([
        Category.findOne({ idCategory: p.categoryId }),
        Brand.findOne({ idBrand: p.brandId }),
      ]);
      const row = {};
      row.idProduct = p.idProduct;
      row.tenProduct = p.tenProduct;
      row.categoryName = cat?.tenCategory;
      row.brandName = br?.tenBrand;
      row.giaBan = p.giaBan;
      row.giaGoc = p.giaGoc;
      row.soLuongTonKho = p.soLuongTonKho;
      row.soLuongDaBan = p.soLuongDaBan;
      row.revenue = p.giaBan * (p.soLuongDaBan || 0);
      row.avgRating = p.avgRating;
      row.totalReviews = p.totalReviews;
      row.isEnabled = p.isEnabled;
      row.isFeatured = p.isFeatured;
      row.ngayTao = p.ngayTao ? toIso(p.ngayTao) : '';
      ws.addRow(cols.map((k) => row[k]));
    }
  } else if (type === 'ORDERS') {
    const cols = request.columns?.length ? request.columns : Object.keys(ORDER_COLUMNS);
    ws.addRow(cols.map((c) => ORDER_COLUMNS[c] || c));
    const orders = await Order.find().sort({ ngayDatHang: -1 }).limit(request.limit || 100).lean();
    for (const o of orders) {
      const row = {
        idOrder: o.idOrder,
        maOrder: o.maOrder,
        customerName: o.hoTen,
        email: o.email,
        soDienThoai: o.soDienThoai,
        tongTienSanPham: o.tongTienSanPham,
        phiVanChuyen: o.phiVanChuyen,
        tienGiamGia: o.tienGiamGia,
        tongTienCuoiCung: o.tongTienCuoiCung,
        orderStatus: o.trangThaiOrder,
        paymentMethod: o.phuongThucThanhToan,
        paymentStatus: o.trangThaiThanhToan,
        diaChiGiaoHang: o.diaChiGiaoHang,
        ngayTao: o.ngayDatHang ? toIso(o.ngayDatHang) : '',
      };
      ws.addRow(cols.map((k) => row[k]));
    }
  } else {
    ws.addRow(['report', type]);
  }
  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}
