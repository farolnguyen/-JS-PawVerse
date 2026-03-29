# 🐾 PawVerse

> Nền tảng thương mại điện tử và quản lý thú cưng toàn diện — mua sắm, đặt dịch vụ, và chăm sóc thú cưng trong một ứng dụng duy nhất.

---

## 📌 Giới Thiệu

**PawVerse** là một ứng dụng web full-stack dành cho những người yêu thú cưng, tích hợp:

- 🛍️ **Cửa hàng thú cưng trực tuyến** — duyệt sản phẩm, thêm vào giỏ hàng, thanh toán
- 📅 **Đặt lịch dịch vụ** — spa, grooming, khám bệnh cho thú cưng
- 🐶 **Hồ sơ thú cưng** — quản lý thông tin, ảnh đại diện cho từng thú cưng
- ⭐ **Đánh giá sản phẩm** — viết review, lọc ngôn ngữ thô tục tự động
- 🤖 **Chatbot AI** — hỗ trợ tư vấn sản phẩm, chăm sóc thú cưng
- 🔔 **Thông báo real-time** — cập nhật trạng thái đơn hàng, booking
- 📊 **Dashboard Admin/Staff** — quản lý sản phẩm, đơn hàng, người dùng, analytics

---

## 🛠️ Công Nghệ Sử Dụng

### Database
| Công nghệ | Phiên bản | Mục đích |
|-----------|-----------|----------|
| **MongoDB** | 7.x+ | Cơ sở dữ liệu NoSQL, lưu trữ dữ liệu dạng document |
| **Mongoose** | 8.x | ODM cho Node.js, quản lý schema và truy vấn dữ liệu |

### Backend
| Công nghệ | Phiên bản | Mục đích |
|-----------|-----------|----------|
| **Node.js** | 20+ | Môi trường chạy backend |
| **Express.js** | 4.x/5.x | Framework xây dựng REST API |
| **JWT** | 9.x | Xác thực người dùng theo token |
| **bcrypt** | 5.x | Mã hóa mật khẩu |
| **dotenv** | 16.x | Quản lý biến môi trường |
| **CORS** | 2.x | Cấu hình truy cập frontend-backend |

### Frontend
| Công nghệ | Phiên bản | Mục đích |
|-----------|-----------|----------|
| **React** | 18/19 | UI framework |
| **Vite** | 5.x+ | Build tool & dev server |
| **React Router** | 6/7 | Client-side routing |
| **Axios** | 1.x | HTTP client |
| **TailwindCSS** | 3.x | Styling |

---

## ✨ Tính Năng Chính

### 👤 Người Dùng (User)
- Đăng ký / Đăng nhập tài khoản
- Xem và cập nhật thông tin cá nhân
- Quản lý hồ sơ thú cưng (thêm, sửa, xóa)

### 🛒 Mua Sắm
- Xem danh sách sản phẩm theo danh mục
- Tìm kiếm và lọc sản phẩm
- Thêm vào giỏ hàng, tạo đơn hàng
- Theo dõi lịch sử đơn hàng

### 📅 Dịch Vụ
- Xem danh sách dịch vụ chăm sóc thú cưng
- Đặt lịch với ngày giờ cụ thể
- Theo dõi trạng thái booking

### ⭐ Đánh Giá
- Viết và xem đánh giá sản phẩm
- Hiển thị điểm rating trung bình

### 🔔 Thông Báo
- Cập nhật trạng thái đơn hàng và lịch dịch vụ
- Đánh dấu đã đọc thông báo

### 🔧 Admin / Staff
- Quản lý sản phẩm (CRUD)
- Quản lý đơn hàng, người dùng, voucher
- Quản lý booking dịch vụ
- Theo dõi thống kê hệ thống

---

## 🔐 Bảo Mật

| Biện pháp | Mô tả |
|-----------|-------|
| **JWT Authentication** | Xác thực người dùng bằng access token |
| **Password Hashing** | Mã hóa mật khẩu bằng bcrypt |
| **Role-based Access** | Phân quyền theo vai trò (ADMIN, STAFF, USER) |
| **Input Validation** | Kiểm tra dữ liệu đầu vào trước khi xử lý |
| **CORS Policy** | Chỉ cho phép origin hợp lệ gọi API |
| **Environment Variables** | Bảo vệ thông tin nhạy cảm qua `.env` |

---

## 🏗️ Cấu Trúc Project

```text
PawVerse/
├── backend/
│   ├── src/
│   │   ├── config/              # Kết nối DB, cấu hình hệ thống
│   │   ├── controllers/         # Xử lý request/response
│   │   ├── models/              # Mongoose models
│   │   ├── routes/              # Định nghĩa API routes
│   │   ├── middleware/          # Auth, validation, error handling
│   │   └── services/            # Business logic
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── api/                 # Axios service calls
│   │   ├── components/          # Shared UI components
│   │   ├── hooks/               # Custom React hooks
│   │   ├── pages/               # Trang người dùng/admin
│   │   └── store/               # Quản lý state
│   ├── package.json
│   └── vite.config.js
│
├── README.md
└── ReadmeProject.md
```

---

## 🚀 Chạy Nhanh

### 1. Cấu hình MongoDB
- Cài MongoDB local hoặc dùng MongoDB Atlas
- Tạo database: `pawverse_db`
- # Lần đầu (hoặc khi DB chưa có data)
npm run seed
 
# Xóa và seed lại từ đầu
npm run seed -- --force

### 2. Cấu hình `.env` cho backend
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/pawverse_db
JWT_SECRET=your_secret_key
```

### 3. Chạy Backend
```powershell
cd backend
npm install
npm run dev
```

### 4. Chạy Frontend
```powershell
cd frontend
npm install
npm run dev
```

### 5. Truy cập
| URL | Mô tả |
|-----|-------|
| http://localhost:5173 | Giao diện người dùng |
| http://localhost:5000 | API backend |

---

## 📷 Vai Trò Hệ Thống

```text
ADMIN ──► Quản lý user, phân quyền, thống kê hệ thống
STAFF ──► Quản lý sản phẩm, đơn hàng, booking dịch vụ, voucher
USER  ──► Mua sắm, đặt dịch vụ, quản lý thú cưng
```

---

**Môn học:** J2EE  
**Trường:** Đại học Hutech
