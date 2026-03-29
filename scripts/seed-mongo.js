/**
 * Seed MongoDB (pawverse_db) directly from migration_data.sql data.
 * No SQL Server required — data is embedded below.
 *
 * Usage:
 *   npm run seed            # skip if data already exists
 *   npm run seed -- --force # drop & re-seed every time
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import Brand from '../src/models/Brand.js';
import Category from '../src/models/Category.js';
import Product from '../src/models/Product.js';
import Counter from '../src/models/Counter.js';

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pawverse_db';

async function seedCounter(name, maxId) {
  if (!maxId || maxId < 1) return;
  await Counter.findOneAndUpdate(
    { _id: name },
    { $max: { seq: maxId } },
    { upsert: true, new: true }
  );
}

// ─── DATA FROM migration_data.sql ────────────────────────────────────────────

const BRANDS = [
  { idBrand: 1,  tenBrand: 'Pate Hug',               moTa: 'Pate cao cấp xuất xứ Thái Lan',                                                                                logo: '/images/brands/PateHug.jpg',        trangThai: 'Hoạt động' },
  { idBrand: 2,  tenBrand: 'Miratorg',                moTa: 'Pate cao cấp với dinh dưỡng toàn diện từ Mỹ',                                                                 logo: '/images/brands/Miratorg.jpg',       trangThai: 'Hoạt động' },
  { idBrand: 3,  tenBrand: 'Pate Meowcat',            moTa: 'Pate tinh túy nuôi dưỡng mèo từ Việt Nam',                                                                    logo: '/images/brands/PateMeowcat.jpg',    trangThai: 'Hoạt động' },
  { idBrand: 4,  tenBrand: 'Whiskas',                 moTa: 'Pate thơm ngon nâng niu sức khỏe mèo từ Thái Lan',                                                            logo: '/images/brands/Whiskas.jpg',        trangThai: 'Hoạt động' },
  { idBrand: 5,  tenBrand: "King's Pet",              moTa: 'Pate thượng hạng kết hợp trái cây từ Việt Nam',                                                               logo: '/images/brands/KingsPet.jpg',       trangThai: 'Hoạt động' },
  { idBrand: 6,  tenBrand: 'Ganado Adult',            moTa: 'Hạt dinh dưỡng thượng hạng nâng tầm sức khỏe thú cưng',                                                      logo: '/images/brands/GanadoAdult.jpg',    trangThai: 'Hoạt động' },
  { idBrand: 7,  tenBrand: 'Lapaw',                   moTa: 'Hạt bổ dưỡng rực rỡ dành cho chó con năng động',                                                             logo: '/images/brands/Lapaw.jpg',          trangThai: 'Hoạt động' },
  { idBrand: 8,  tenBrand: 'Reflex',                  moTa: 'Hạt tinh hoa hỗ trợ mèo triệt sản vượt trội',                                                                logo: '/images/brands/Reflex.jpg',         trangThai: 'Hoạt động' },
  { idBrand: 9,  tenBrand: 'Zenith',                  moTa: 'Hạt mềm quyến rũ, kiến tạo sức khỏe hoàn hảo cho mèo',                                                      logo: '/images/brands/Zenith.jpg',         trangThai: 'Hoạt động' },
  { idBrand: 10, tenBrand: 'Catsrang All Life Stage', moTa: 'Hạt toàn diện chinh phục mọi giai đoạn sống của mèo',                                                        logo: '/images/brands/Catsrang.jpg',       trangThai: 'Hoạt động' },
  { idBrand: 11, tenBrand: 'Me-O',                    moTa: 'Thương hiệu Me-O rực rỡ từ Perfect Companion Group Thái Lan, mang đến dinh dưỡng đỉnh cao cho mèo',          logo: '/images/brands/MeO.jpg',            trangThai: 'Hoạt động' },
  { idBrand: 12, tenBrand: 'Catty Man',               moTa: 'Catty Man lộng lẫy từ Nhật Bản, chuyên chinh phục mèo với thưởng thức tinh túy',                            logo: '/images/brands/CattyMan.jpg',       trangThai: 'Hoạt động' },
  { idBrand: 13, tenBrand: 'Bowwow',                  moTa: 'Bowwow huyền thoại từ Hàn Quốc, nâng tầm sức khỏe và niềm vui cho chó',                                     logo: '/images/brands/Bowwow.jpg',         trangThai: 'Hoạt động' },
  { idBrand: 14, tenBrand: 'Doggy Man',               moTa: 'Doggy Man trứ danh Nhật Bản, trao tặng chó những khoảnh khắc thưởng thức tuyệt vời',                        logo: '/images/brands/DoggyMan.jpg',       trangThai: 'Hoạt động' },
  { idBrand: 15, tenBrand: 'Predogen',                moTa: 'Predogen rực rỡ, mang đến sức khỏe vượt trội cho thú cưng với công thức tiên tiến',                         logo: '/images/brands/Predogen.jpg',       trangThai: 'Hoạt động' },
  { idBrand: 16, tenBrand: 'Drontal',                 moTa: 'Drontal huyền thoại, bảo vệ thú cưng khỏi ký sinh trùng bằng tinh hoa y học',                               logo: '/images/brands/Drontal.jpg',        trangThai: 'Hoạt động' },
  { idBrand: 17, tenBrand: 'Nexgard Spectra',         moTa: 'Nexgard Spectra lộng lẫy, chinh phục ký sinh trùng với công nghệ đỉnh cao',                                  logo: '/images/brands/NexgardSpectra.jpg', trangThai: 'Hoạt động' },
  { idBrand: 18, tenBrand: 'Frontline',               moTa: 'Frontline trứ danh, trao tặng thú cưng lớp phòng thủ hoàn hảo trước côn trùng',                             logo: '/images/brands/Frontline.jpg',      trangThai: 'Hoạt động' },
  { idBrand: 19, tenBrand: 'No Brand',                moTa: 'No Brand tràn đầy sáng tạo, mang đến niềm vui bất tận cho thú cưng',                                        logo: '/images/brands/NoBrand.jpg',        trangThai: 'Hoạt động' },
  { idBrand: 20, tenBrand: 'Catty',                   moTa: 'Catty rực rỡ, khơi nguồn hứng khởi với đồ chơi đẳng cấp cho thú cưng',                                      logo: '/images/brands/Catty.jpg',          trangThai: 'Hoạt động' },
  { idBrand: 21, tenBrand: 'ND',                      moTa: 'ND lộng lẫy, trao tặng thú cưng dụng cụ tiện ích và phong cách đỉnh cao',                                   logo: '/images/brands/ND.jpg',             trangThai: 'Hoạt động' },
  { idBrand: 22, tenBrand: 'Teddy',                   moTa: 'Teddy huyền ảo, mang đến phụ kiện sang trọng và đẳng cấp cho thú cưng',                                     logo: '/images/brands/Teddy.jpg',          trangThai: 'Hoạt động' },
  { idBrand: 23, tenBrand: 'Budle Budle',             moTa: 'Budle Budle rực rỡ, mang đến sự tinh sạch vượt bậc cho thú cưng',                                           logo: '/images/brands/BudleBudle.jpg',     trangThai: 'Hoạt động' },
  { idBrand: 24, tenBrand: 'Yu',                      moTa: 'Yu lộng lẫy, bảo vệ thú cưng với hương thơm tinh tế và vệ sinh hoàn hảo',                                   logo: '/images/brands/Yu.jpg',             trangThai: 'Hoạt động' },
  { idBrand: 25, tenBrand: 'Cature',                  moTa: 'Cature huyền thoại, nâng niu thú cưng bằng giải pháp vệ sinh đỉnh cao',                                     logo: '/images/brands/Cature.jpg',         trangThai: 'Hoạt động' },
  { idBrand: 26, tenBrand: 'Tropiclean',              moTa: 'Tropiclean trứ danh, trao tặng thú cưng làn da sạch sẽ và sức khỏe rạng ngời',                              logo: '/images/brands/Tropiclean.jpg',     trangThai: 'Hoạt động' },
  { idBrand: 27, tenBrand: 'PawHut',                  moTa: 'Thương hiệu phụ kiện thú cưng cao cấp',                                                                       logo: '/images/brands/pawhut.png',         trangThai: 'Hoạt động' },
  { idBrand: 28, tenBrand: 'PetSafe',                 moTa: 'Chuyên về đồ dùng thú cưng an toàn',                                                                          logo: '/images/brands/petsafe.png',        trangThai: 'Hoạt động' },
  { idBrand: 29, tenBrand: 'Trixie',                  moTa: 'Thương hiệu chăm sóc thú cưng đến từ Đức',                                                                   logo: '/images/brands/trixie.png',         trangThai: 'Hoạt động' },
  { idBrand: 30, tenBrand: 'Catit',                   moTa: 'Chuyên dụng cho mèo với thiết kế sáng tạo',                                                                   logo: '/images/brands/catit.jpg',          trangThai: 'Hoạt động' },
  { idBrand: 31, tenBrand: 'Ferplast',                moTa: 'Đồ dùng cao cấp cho thú cưng từ Ý',                                                                          logo: '/images/brands/ferplast.jpg',       trangThai: 'Hoạt động' },
  { idBrand: 32, tenBrand: 'Royal Canin',             moTa: 'Thức ăn và phụ kiện cao cấp',                                                                                 logo: '/images/brands/royal-canin.png',    trangThai: 'Hoạt động' },
];

const CATEGORIES = [
  { idCategory: 1, tenCategory: 'Pate',                  moTa: 'Các loại pate chất lượng cho thú cưng',                     hinhAnh: '/images/categories/Pate.png',              trangThai: 'Hoạt động' },
  { idCategory: 2, tenCategory: 'Thức ăn hạt',           moTa: 'Thức ăn hạt chất lượng đỉnh cao cho thú cưng',              hinhAnh: '/images/categories/ThucAnHat.png',         trangThai: 'Hoạt động' },
  { idCategory: 3, tenCategory: 'Bánh thưởng',           moTa: 'Các loại bánh thưởng cho thú cưng',                        hinhAnh: '/images/categories/BanhThuong.png',        trangThai: 'Hoạt động' },
  { idCategory: 4, tenCategory: 'Thực phẩm chức năng',   moTa: 'Các loại thuốc và thực phẩm bổ sung cho thú cưng',          hinhAnh: '/images/categories/ThucPhamChucNang.png',  trangThai: 'Hoạt động' },
  { idCategory: 5, tenCategory: 'Đồ chơi',               moTa: 'Đồ chơi độc đáo lôi cuốn cho thú cưng',                    hinhAnh: '/images/categories/DoChoi.png',            trangThai: 'Hoạt động' },
  { idCategory: 6, tenCategory: 'Dụng cụ',               moTa: 'Dụng cụ tiện ích đa dụng cho thú cưng',                    hinhAnh: '/images/categories/DungCu.png',            trangThai: 'Hoạt động' },
  { idCategory: 7, tenCategory: 'Phụ kiện',              moTa: 'Phụ kiện sang trọng quyến rũ cho thú cưng',                hinhAnh: '/images/categories/PhuKien.png',           trangThai: 'Hoạt động' },
  { idCategory: 8, tenCategory: 'Vệ sinh',               moTa: 'Sản phẩm vệ sinh cho thú cưng',                            hinhAnh: '/images/categories/VeSinh.png',            trangThai: 'Hoạt động' },
];

// product_images keyed by idProduct (1-based, from migration_data.sql)
const IMAGES = {
  1:  [{ imageUrl: '/Images/product/pate/pate_hug_120g.png',                    isThumbnail: true, displayOrder: 0 }],
  2:  [{ imageUrl: '/Images/product/pate/pate_miratorg_85g.png',                isThumbnail: true, displayOrder: 0 }],
  3:  [{ imageUrl: '/Images/product/pate/pate_meowcat_70g.png',                 isThumbnail: true, displayOrder: 0 }],
  4:  [{ imageUrl: '/Images/product/pate/pate_whiskas_400g.png',                isThumbnail: true, displayOrder: 0 }],
  5:  [{ imageUrl: '/Images/product/pate/pate_kings_pet_380g.png',              isThumbnail: true, displayOrder: 0 }],
  6:  [{ imageUrl: '/Images/product/thucanhat/ganado_3kg.png',                  isThumbnail: true, displayOrder: 0 }],
  7:  [{ imageUrl: '/Images/product/thucanhat/lapaw_400g.png',                  isThumbnail: true, displayOrder: 0 }],
  8:  [{ imageUrl: '/Images/product/thucanhat/reflex_2kg.png',                  isThumbnail: true, displayOrder: 0 }],
  9:  [{ imageUrl: '/Images/product/thucanhat/zenith_1.2kg.png',                isThumbnail: true, displayOrder: 0 }],
  10: [{ imageUrl: '/Images/product/thucanhat/catsrang_2kg.png',                isThumbnail: true, displayOrder: 0 }],
  11: [{ imageUrl: '/Images/product/banhthuong/meo_50g.png',                    isThumbnail: true, displayOrder: 0 }],
  12: [{ imageUrl: '/Images/product/banhthuong/catty_man_30g.png',              isThumbnail: true, displayOrder: 0 }],
  13: [{ imageUrl: '/Images/product/banhthuong/bowwow_120g.png',                isThumbnail: true, displayOrder: 0 }],
  14: [{ imageUrl: '/Images/product/banhthuong/doggy_man_100g.png',             isThumbnail: true, displayOrder: 0 }],
  15: [{ imageUrl: '/Images/product/banhthuong/que_co_meo_200g.png',            isThumbnail: true, displayOrder: 0 }],
  16: [{ imageUrl: '/Images/product/thucphamchucnang/predogen_cho_110g.png',    isThumbnail: true, displayOrder: 0 }],
  17: [{ imageUrl: '/Images/product/thucphamchucnang/predogen_meo_110g.png',    isThumbnail: true, displayOrder: 0 }],
  18: [{ imageUrl: '/Images/product/thucphamchucnang/drontal_cho.png',          isThumbnail: true, displayOrder: 0 }],
  19: [{ imageUrl: '/Images/product/thucphamchucnang/nexgard_spectra.png',      isThumbnail: true, displayOrder: 0 }],
  20: [{ imageUrl: '/Images/product/thucphamchucnang/frontline_meo.png',        isThumbnail: true, displayOrder: 0 }],
  21: [{ imageUrl: '/Images/product/dochoi/tru_cao_65cm.png',                   isThumbnail: true, displayOrder: 0 }],
  22: [{ imageUrl: '/Images/product/dochoi/ca_lon.png',                         isThumbnail: true, displayOrder: 0 }],
  23: [{ imageUrl: '/Images/product/dochoi/que_tet_45cm.png',                   isThumbnail: true, displayOrder: 0 }],
  24: [{ imageUrl: '/Images/product/dochoi/chuong_huan_luyen.png',              isThumbnail: true, displayOrder: 0 }],
  25: [{ imageUrl: '/Images/product/dochoi/ban_cao_mong.png',                   isThumbnail: true, displayOrder: 0 }],
  26: [{ imageUrl: '/Images/product/dungcu/bat_trai_dau.png',                   isThumbnail: true, displayOrder: 0 }],
  27: [{ imageUrl: '/Images/product/dungcu/luoc_bo_chet.png',                   isThumbnail: true, displayOrder: 0 }],
  28: [{ imageUrl: '/Images/product/dungcu/cay_lan_long.png',                   isThumbnail: true, displayOrder: 0 }],
  29: [{ imageUrl: '/Images/product/dungcu/binh_thuc_an.png',                   isThumbnail: true, displayOrder: 0 }],
  30: [{ imageUrl: '/Images/product/dungcu/may_loc_nuoc.png',                   isThumbnail: true, displayOrder: 0 }],
  31: [{ imageUrl: '/Images/product/phukien/vong_co_chuong.png',                isThumbnail: true, displayOrder: 0 }],
  32: [{ imageUrl: '/Images/product/phukien/balo_phuong_gia.png',               isThumbnail: true, displayOrder: 0 }],
  33: [{ imageUrl: '/Images/product/phukien/day_dat_balo.png',                  isThumbnail: true, displayOrder: 0 }],
  34: [{ imageUrl: '/Images/product/phukien/ro_mom_hong.png',                   isThumbnail: true, displayOrder: 0 }],
  35: [{ imageUrl: '/Images/product/phukien/vay_trung_thu.png',                 isThumbnail: true, displayOrder: 0 }],
  36: [{ imageUrl: '/Images/product/vesinh/khay_luoi_cho.png',                  isThumbnail: true, displayOrder: 0 }],
  37: [{ imageUrl: '/Images/product/vesinh/xit_rang_budle.png',                 isThumbnail: true, displayOrder: 0 }],
  38: [{ imageUrl: '/Images/product/vesinh/dau_tam_yu.png',                     isThumbnail: true, displayOrder: 0 }],
  39: [{ imageUrl: '/Images/product/vesinh/cat_cature_6l.png',                  isThumbnail: true, displayOrder: 0 }],
  40: [{ imageUrl: '/Images/product/vesinh/xit_rang_tropiclean.png',            isThumbnail: true, displayOrder: 0 }],
};

function p(id, tenProduct, moTa, categoryId, brandId, giaBan, giaGoc, soLuongTonKho, soLuongDaBan, trongLuong, mauSac, xuatXu) {
  return {
    idProduct: id,
    tenProduct,
    moTa,
    categoryId,
    brandId,
    giaBan,
    giaGoc,
    soLuongTonKho,
    soLuongDaBan,
    trongLuong,
    mauSac,
    xuatXu,
    ngaySanXuat: new Date('2025-07-01'),
    hanSuDung:   new Date('2026-07-01'),
    isFeatured: false,
    isEnabled:  true,
    soLanXem:   0,
    avgRating:  0,
    totalReviews: 0,
    productImages: IMAGES[id] || [],
  };
}

const PRODUCTS = [
  // ── PATE (category 1) ────────────────────────────────────────────────────
  p(1,  'Pate Hug cho chó (120g)',
        'Thức ăn cho chó đầy đủ dinh dưỡng, phù hợp mọi giống chó. Không dành cho thú cưng dị ứng đạm gà, gan cừu. Thích hợp cho Siberian_husky',
        1, 1, 19000, 15000, 100, 50, '120g', 'Xanh lá', 'Thái Lan'),
  p(2,  'Pate Cho Chó - Thức Ăn Xốt Ướt Cho Chó (85g)',
        'Pate cho chó đầy đủ dinh dưỡng toàn vẹn, giúp bé dễ dàng tiêu hóa. Không dành cho thú cưng dị ứng đạm gà, cừu, bò. Thích hợp cho Siberian_husky',
        1, 2, 22000, 17000, 120, 60, '85g', 'Đỏ', 'Mỹ'),
  p(3,  'Pate Meowcat Dành Cho Mèo Đủ 8 Vị (70g)',
        'Pate cho mèo kích thích thèm ăn, nuôi dưỡng hệ thần kinh, giúp mắt sáng khỏe. Luôn có sẵn nước cho mèo uống.',
        1, 3, 15000, 12000, 150, 70, '70g', 'Hồng', 'Việt Nam'),
  p(4,  'Pate Whiskas Dành Cho Mèo (400g)',
        'Pate cho mèo kích thích thèm ăn, nuôi dưỡng hệ thần kinh, giúp mắt tinh anh. Luôn có nước, tránh nắng.',
        1, 4, 42000, 35000, 200, 90, '400g', 'Vàng', 'Thái Lan'),
  p(5,  "Pate King pet cao cấp Gà, Cá & Trái Cây cho bé Cún và Mèo (380g)",
        'Pate cho chó, mèo kết hợp trái cây hợp lý. Không ăn quá nhiều 3 ngày đầu, dùng trong 5 ngày sau khi khui.',
        1, 5, 55000, 45000, 180, 80, '380g', 'Xanh dương', 'Việt Nam'),

  // ── THỨC ĂN HẠT (category 2) ─────────────────────────────────────────────
  p(6,  'Thức Ăn Hạt Ganado Adult Vị Cừu Và Gạo (3KG)',
        'Thức ăn hạt khô dinh dưỡng tốt nhất cho thú cưng. Không ăn thường xuyên, cần uống nhiều nước.',
        2, 6, 210000, 180000, 150, 70, '3kg', 'Xanh lá', 'Việt Nam'),
  p(7,  'Thức Ăn Hạt Lapaw Dinh Dưỡng Hỗn Hợp Dành Cho Chó Con (400g)',
        'Thức ăn hạt khô dinh dưỡng cho chó con. Không ăn thường xuyên, cần uống nhiều nước.',
        2, 7, 65000, 55000, 120, 50, '400g', 'Đỏ', 'Việt Nam'),
  p(8,  'Thức Ăn Hạt Reflex cho mèo triệt sản vị cá hồi (2kg)',
        'Thức ăn hạt khô cho mèo triệt sản. Kiểm soát kỹ tránh béo phì, trộn với cơm hoặc pate.',
        2, 8, 199000, 170000, 100, 40, '2kg', 'Hồng', 'Thổ Nhĩ Kỳ'),
  p(9,  'Thức Ăn hạt Zenith cho mèo dạng mềm (1.2Kg)',
        'Thành phần dễ tiêu, hỗ trợ tiêu hóa và lông mượt. Tránh trộn hạt cứng, phù hợp chế độ riêng.',
        2, 9, 260000, 220000, 80, 30, '1.2kg', 'Vàng', 'Mỹ'),
  p(10, 'Catsrang hỗn hợp hoàn chỉnh hỗn hợp cho mèo (2kg)',
        'Thức ăn hạt hỗ trợ tiêu hóa, giảm mùi hôi. Kết hợp nước sạch hoặc pate, tuân theo chỉ định bác sĩ.',
        2, 10, 320000, 280000, 90, 35, '2kg', 'Xanh dương', 'Mỹ'),

  // ── BÁNH THƯỞNG (category 3) ──────────────────────────────────────────────
  p(11, 'Bánh Thưởng Me-O Cho Mèo (50g)',
        'Bánh thưởng Me-O rực rỡ từ Perfect Companion Group, mang hương vị hấp dẫn, hỗ trợ tiêu hóa và lông mượt. Phù hợp huấn luyện, không thay thế bữa chính, tránh lạm dụng.',
        3, 11, 28000, 22000, 120, 60, '50g', 'Xanh lá', 'Thái Lan'),
  p(12, 'Viên thịt hỗ trợ tiêu búi lông Catty Man cho mèo (30g)',
        'Viên thưởng Catty Man lộng lẫy, chinh phục mèo với tinh túy hỗ trợ tiêu búi lông. Không thay thế bữa chính, tham khảo bác sĩ nếu cần.',
        3, 12, 32000, 25000, 100, 40, '30g', 'Đỏ', 'Nhật Bản'),
  p(13, 'Sandwich hỗn hợp Bowwow cho chó (120g)',
        'Bánh sandwich Bowwow huyền thoại, nâng tầm sức khỏe và tiêu hóa cho chó. Không thay thế bữa chính, tránh ẩm sau mở bao.',
        3, 13, 60000, 50000, 150, 70, '120g', 'Hồng', 'Hàn Quốc'),
  p(14, 'Que cuốn thịt gà cho chó 10 cây (100g)',
        'Que thịt gà Doggy Man trứ danh, trao thưởng thức tuyệt vời, làm sạch răng và giảm căng thẳng. Dùng sau bữa chính, giữ nước sạch.',
        3, 14, 77000, 65000, 90, 45, '100g', 'Vàng', 'Nhật Bản'),
  p(15, 'Que cỏ mèo (200g)',
        'Que cỏ Me-O rực rỡ, kích thích thần kinh và giảm stress tự nhiên. Dùng 3-5 lần/tuần, theo dõi phản ứng ban đầu.',
        3, 11, 45000, 35000, 110, 50, '200g', 'Xanh dương', 'Nhật Bản'),

  // ── THỰC PHẨM CHỨC NĂNG (category 4) ────────────────────────────────────
  p(16, 'Sữa Bột Cho Chó Predogen (110g)',
        'Sữa Predogen rực rỡ bổ sung dinh dưỡng vượt trội cho chó con, hồi phục hoặc mang thai. Pha nước ấm 40-50°C, dùng ngay, tránh nước sôi. Chihuahua',
        4, 15, 55000, 45000, 150, 70, '110g', 'Xanh lá', 'New Zealand'),
  p(17, 'Sữa Bột Cho Mèo Predogen (110g)',
        'Sữa Predogen lộng lẫy hỗ trợ mèo con và mèo yếu, tăng đề kháng. Pha nước ấm 40-50°C, bảo quản lạnh 24h, không dùng nếu đổi màu.',
        4, 15, 50000, 40000, 140, 60, '110g', 'Hồng', 'New Zealand'),
  p(18, 'Thuốc xổ giun Drontal cho bé cún',
        'Drontal huyền thoại tẩy giun phổ rộng cho chó, hiệu quả nhanh. Dùng 1 viên/10kg, không kết hợp với Piperazine, tránh dùng cho chó mang thai dưới 40 ngày.',
        4, 16, 50000, 40000, 120, 50, 'N/A', 'Đỏ', 'New Zealand'),
  p(19, 'Nexgard Spectra trị ve, bọ chét, giun cho cún (2 - 3.5kg)',
        'Nexgard Spectra lộng lẫy bảo vệ chó nhỏ (2-3.5kg) khỏi ve, bọ chét, giun. Dùng 1 viên/tháng, không tăng liều, theo dõi phản ứng.',
        4, 17, 300000, 250000, 100, 40, 'N/A', 'Vàng', 'Pháp'),
  p(20, 'Thuốc nhỏ gáy trị ve, rận, bọ chét Frontline cho mèo',
        'Frontline trứ danh diệt ve, rận, bọ chét cho mèo, hiệu quả 24h, kéo dài 4 tuần. Không tắm 48h, tránh mèo liếm.',
        4, 18, 155000, 130000, 130, 60, 'N/A', 'Xanh dương', 'Pháp'),

  // ── ĐỒ CHƠI (category 5) ─────────────────────────────────────────────────
  p(21, 'Trụ cào móng mèo 3 tầng cao 65cm',
        'Trụ cào Me-O rực rỡ thiết kế 3 tầng, giúp mèo cào móng, leo trèo, giảm stress. Đặt cố định, kiểm tra ốc vít, tránh nhai dây sisal.',
        5, 19, 750000, 600000, 80, 30, 'N/A', 'Xanh lá', 'Việt Nam'),
  p(22, 'Đồ chơi cá lớn cho thú cưng',
        'Đồ chơi No Brand tràn đầy sáng tạo, hình cá lớn mềm mại, giảm stress, phù hợp ôm ngủ. Kiểm tra định kỳ, tránh nhai rách.',
        5, 20, 90000, 70000, 120, 50, 'N/A', 'Đỏ', 'Việt Nam'),
  p(23, 'Que tét đít cho mèo 45cm',
        'Que Catty rực rỡ kích thích săn mồi, tăng vận động cho mèo. Dùng 5-15 phút/lần, giám sát, tránh nuốt dây.',
        5, 21, 35000, 25000, 150, 70, 'N/A', 'Hồng', 'Việt Nam'),
  p(24, 'Chuông huấn luyện cho thú cưng',
        'Chuông Me-O rực rỡ hỗ trợ huấn luyện, tăng phản xạ giao tiếp. Luyện 3-5 lần/ngày, không để cắn phá.',
        5, 19, 49000, 40000, 100, 40, 'N/A', 'Vàng', 'Việt Nam'),
  p(25, 'Bàn cào móng cho thú cưng',
        'Bàn cào Catty rực rỡ giúp mài móng, giảm stress, bảo vệ nội thất. Thay khi mòn, tránh ẩm, vệ sinh khô.',
        5, 21, 100000, 80000, 90, 35, 'N/A', 'Xanh dương', 'Trung Quốc'),

  // ── DỤNG CỤ (category 6) ─────────────────────────────────────────────────
  p(26, 'Bát ăn đơn hình trái dâu',
        'Bát No Brand tràn đầy sáng tạo, dáng trái dâu ngộ nghĩnh, chống trượt, dễ vệ sinh. Rửa sau dùng, tránh nắng gắt, thay sau 6-12 tháng.',
        6, 20, 50000, 40000, 200, 80, 'N/A', 'Đỏ', 'Trung Quốc'),
  p(27, 'Lược chải bọ chét ND cho thú cưng',
        'Lược ND lộng lẫy loại bỏ bọ chét, lông rụng, làm sạch da. Dùng 2-3 lần/tuần, vệ sinh sau mỗi lần, tránh lực mạnh.',
        6, 22, 150000, 120000, 150, 60, 'N/A', 'Xanh lá', 'Trung Quốc'),
  p(28, 'Set cây lăn làm sạch lông chó mèo trên quần áo',
        'Cây lăn Me-O rực rỡ loại bỏ lông rụng nhanh chóng. Dùng hàng ngày, thay keo khi hết dính, tránh bề mặt ướt.',
        6, 11, 120000, 100000, 180, 70, 'N/A', 'Hồng', 'Trung Quốc'),
  p(29, 'Bình thức ăn tự động (1.5 – 2.5kg)',
        'Bình Whiskas trứ danh cung cấp thức ăn khô tự động, lý tưởng khi vắng nhà. Vệ sinh định kỳ, chỉ dùng hạt khô.',
        6, 4, 300000, 250000, 120, 50, 'N/A', 'Vàng', 'Trung Quốc'),
  p(30, 'Máy lọc nước vuông cho thú cưng',
        'Máy Catty rực rỡ lọc nước sạch, kích thích uống nước. Thay nước 1-2 ngày, vệ sinh định kỳ, thay lõi 2-4 tuần.',
        6, 21, 140000, 110000, 100, 40, 'N/A', 'Xanh dương', 'Việt Nam'),

  // ── PHỤ KIỆN (category 7) ────────────────────────────────────────────────
  p(31, 'Vòng cổ có chuông cho thú cưng',
        'Vòng cổ No Brand tràn đầy sáng tạo, phát chuông nhận diện vị trí, an toàn khi ra ngoài. Không siết chặt, kiểm tra định kỳ. Chihuahua',
        7, 20, 25000, 20000, 250, 100, 'N/A', 'Xanh lá', 'Việt Nam'),
  p(32, 'Balo mang thú cưng hộp vuông hình phi hành gia',
        'Balo Me-O rực rỡ với kính phi hành gia, an toàn di chuyển. Thú cưng quen chật trước, kiểm tra khóa, vệ sinh thường xuyên.',
        7, 11, 550000, 450000, 80, 30, 'N/A', 'Đỏ', 'Nhật Bản'),
  p(33, 'Dây dắt balo cho thú cưng',
        'Dây dắt Teddy huyền ảo điều chỉnh linh hoạt, kiểm soát an toàn. Kiểm tra độ bền, vệ sinh định kỳ, không kéo mạnh.',
        7, 23, 95000, 75000, 150, 60, 'N/A', 'Hồng', 'Nhật Bản'),
  p(34, 'Rọ mõm màu hồng',
        'Rọ mõm Teddy huyền ảo kiểm soát cắn phá, thoáng khí. Không dùng lâu, tháo khi an toàn, tránh siết chặt.',
        7, 23, 60000, 50000, 120, 50, 'N/A', 'Hồng', 'Nhật Bản'),
  p(35, 'Váy tết Trung Thu',
        'Váy Me-O rực rỡ với họa tiết Trung Thu, chụp ảnh lý tưởng. Chọn size phù hợp, giặt tay, không mặc nóng.',
        7, 11, 130000, 100000, 100, 40, 'N/A', 'Vàng', 'Việt Nam'),

  // ── VỆ SINH (category 8) ─────────────────────────────────────────────────
  p(36, 'Khay vệ sinh lưới cho chó',
        'Khay Teddy huyền ảo hỗ trợ chó đi vệ sinh đúng chỗ, chống dẫm bẩn. Rửa thường xuyên, đặt cố định, huấn luyện kèm thưởng. Chihuahua',
        8, 22, 280000, 230000, 120, 50, 'N/A', 'Xanh lá', 'Nhật Bản'),
  p(37, 'Xịt vệ sinh răng miệng cho chó Budle Budle (100ml)',
        'Xịt Budle Budle rực rỡ khử mùi hôi miệng, ngăn mảng bám. Dùng 1-2 lần/ngày, tránh mắt, đậy kín.',
        8, 23, 120000, 100000, 150, 60, 'N/A', 'Đỏ', 'Hàn Quốc'),
  p(38, 'Dầu tắm Yu cho thú cưng (400ml)',
        'Dầu Yu lộng lẫy làm sạch lông, khử mùi, dưỡng da. Dùng 1-2 lần/tuần, tránh mắt, xả kỹ.',
        8, 24, 380000, 320000, 100, 40, '400ml', 'Hồng', 'Hàn Quốc'),
  p(39, 'Cát Cature cho mèo (6L)',
        'Cát Cature huyền thoại vón cục nhanh, khử mùi hiệu quả. Thay 5-7 ngày, không đổ toilet, bảo quản khô.',
        8, 25, 155000, 130000, 200, 80, '6L', 'Xanh dương', 'Nhật Bản'),
  p(40, 'Xịt răng miệng Tropiclean khử mùi hôi cho cún (118ml)',
        'Xịt Tropiclean trứ danh khử mùi hôi miệng, giảm vi khuẩn. Dùng 1-2 lần/ngày, tránh mắt, không cho chó dưới 8 tuần.',
        8, 26, 300000, 250000, 130, 50, '118ml', 'Vàng', 'Mỹ'),
];

// ─── MAIN ────────────────────────────────────────────────────────────────────

async function main() {
  const force = process.argv.includes('--force');

  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB:', mongoUri);

  const existingBrands = await Brand.countDocuments();
  if (existingBrands > 0 && !force) {
    console.log(`\nDatabase already has ${existingBrands} brands.`);
    console.log('Run with --force to drop and re-seed: npm run seed -- --force');
    await mongoose.disconnect();
    return;
  }

  if (force && existingBrands > 0) {
    await Brand.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Counter.deleteMany({ _id: { $in: ['brand', 'category', 'product'] } });
    console.log('Cleared existing brands, categories and products.');
  }

  await Brand.insertMany(BRANDS);
  console.log(`Inserted ${BRANDS.length} brands.`);

  await Category.insertMany(CATEGORIES);
  console.log(`Inserted ${CATEGORIES.length} categories.`);

  await Product.insertMany(PRODUCTS);
  console.log(`Inserted ${PRODUCTS.length} products (with embedded images).`);

  await seedCounter('brand',    Math.max(...BRANDS.map((b) => b.idBrand)));
  await seedCounter('category', Math.max(...CATEGORIES.map((c) => c.idCategory)));
  await seedCounter('product',  Math.max(...PRODUCTS.map((p) => p.idProduct)));
  console.log('Counters updated.');

  console.log('\n✓ Seed complete.');
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
