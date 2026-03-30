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

/** Readable string from Excel cell (trimmed); handles number, shared string, formula result. */
export function cellString(cell) {
  if (!cell || cell.value == null) return '';
  const v = cell.value;
  if (typeof v === 'number' && !Number.isNaN(v)) return String(v).trim();
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'object') {
    if (v.result != null) return String(v.result).trim();
    if (v.text != null) return String(v.text).trim();
    if (Array.isArray(v.richText)) {
      return v.richText.map((p) => p.text || '').join('').trim();
    }
  }
  const t = cell.text;
  return t != null ? String(t).trim() : '';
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

function cellNumber(cell) {
  const v = cell?.value;
  if (v == null) return 0;
  if (typeof v === 'number' && !Number.isNaN(v)) return v;
  if (typeof v === 'object' && v.result != null) {
    const n = Number(v.result);
    return Number.isNaN(n) ? 0 : n;
  }
  const raw = String(v).replace(/,/g, '').trim();
  const n = Number(raw);
  return Number.isNaN(n) ? 0 : n;
}

function cellNumberOrNull(cell) {
  const v = cell?.value;
  if (v == null || v === '') return null;
  if (typeof v === 'number' && !Number.isNaN(v)) return v;
  if (typeof v === 'object' && v.result != null) {
    const n = Number(v.result);
    return Number.isNaN(n) ? null : n;
  }
  const raw = String(v).replace(/,/g, '').trim();
  const n = Number(raw);
  return Number.isNaN(n) ? null : n;
}

export async function parseImportPreview(filePath) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  const ws = wb.worksheets[0];
  const rows = [];
  if (!ws) {
    return {
      totalRows: 0,
      validRows: 0,
      invalidRows: 0,
      newProducts: 0,
      existingProducts: 0,
      rows: [],
      globalErrors: ['File Excel không có sheet dữ liệu.'],
    };
  }
  ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const r = {
      rowNumber: rowNumber - 1,
      tenProduct: cellString(row.getCell(1)),
      moTa: cellString(row.getCell(2)),
      danhMuc: cellString(row.getCell(3)),
      thuongHieu: cellString(row.getCell(4)),
      giaBan: cellNumber(row.getCell(5)),
      giaGoc: cellNumberOrNull(row.getCell(6)),
      soLuongTonKho: cellNumber(row.getCell(7)),
      imageUrls: cellString(row.getCell(8))
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean),
      exists: false,
      existingProductId: null,
      existingProductName: null,
      existingStock: null,
      action: 'CREATE',
      valid: false,
      errors: [],
    };
    rows.push(r);
  });
  return {
    totalRows: rows.length,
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
