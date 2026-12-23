# Hệ thống Quản lý và Đặt lịch Phòng Gym (Gym & Fitness Booking System)

Đồ án môn **Cơ sở dữ liệu** — Trường Đại học Công nghệ Giao thông Vận tải (UTT)  
**Giảng viên hướng dẫn:** ThS. Trần Đức Thắng  
**Nhóm thực hiện:** Nhóm 11 (5 thành viên) — Nhóm trưởng: **Trần Văn Dũng**

---

## 1. Công nghệ cốt lõi

| Tầng | Công nghệ sử dụng | Điểm nhấn kỹ thuật |
| :--- | :--- | :--- |
| **Database (Trọng tâm)** | **PostgreSQL 19** (`btree_gist`) | 9 bảng chuẩn **3NF** (`snake_case`), 2 **Exclusion Constraints** (`tstzrange` nửa mở `[)`), 5 **Triggers**, 1 **Stored Function** (`FOR UPDATE`), 3 **Partial** & 2 **Composite Indexes**, 4 **SQL Views**. |
| **Backend** | **Node.js + ExpressJS v4 + TypeScript** | **Prisma ORM v6** (`^6.19.3`) kết hợp **Raw SQL** (`$queryRaw`, `$transaction`), xác thực **JWT + Bcrypt**, validate **Zod**, RBAC 3 cấp (`Admin`, `PT`, `Member`), map chuẩn SQLSTATE PostgreSQL (`23P01`, `23505`, `P0001`, `23514`, `23503`). |
| **Frontend** | **ReactJS (Vite) + TypeScript + TailwindCSS v4** | React Router, Axios interceptor tự gắn Bearer JWT, kiểm soát route theo vai trò (`ProtectedRoute`), giao diện quản trị & người dùng responsive. |

---

## 2. Cấu trúc thư mục Monorepo

```text
gym-booking-system/
├── .gitignore
├── PROJECT_CONTEXT.md                     # Tài liệu bộ nhớ kiến trúc & phân công 5 thành viên
├── README.md                              # Hướng dẫn cài đặt & sử dụng (file này)
├── database/
│   ├── 01_gym_booking_init.sql            # Khởi tạo 9 bảng 3NF + lõi PG nâng cao + seed mẫu
│   ├── 02_gym_booking_test_and_demo.sql   # 8 kịch bản kiểm thử (gồm demo khóa 2 tab song song)
│   ├── 03_gym_booking_seed_10k.sql        # Sinh 45.000+ bản ghi giả lập phục vụ benchmark
│   ├── 04_gym_booking_benchmark.sql       # Đo EXPLAIN (ANALYZE, BUFFERS) trước & sau Index
│   └── backup/.gitkeep                    # Thư mục lưu file backup pg_dump (GĐ 4)
├── backend/
│   ├── .env.example                       # Mẫu biến môi trường Backend
│   ├── package.json
│   ├── prisma.config.ts                   # Nạp .env bằng dotenv/config cho Prisma v6
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma                  # Lược đồ 9 bảng 3NF
│   │   ├── seed.ts                        # Seed dữ liệu mẫu với mật khẩu bcrypt thật
│   │   └── migrations/                    # 2 Migrations: init_tables & add_pg_advanced
│   └── src/
│       ├── index.ts                       # Entry point Express (port 5000) + /api/health
│       ├── config/prisma.ts               # Singleton PrismaClient
│       ├── utils/app-error.ts             # Class AppError chuẩn hóa lỗi nghiệp vụ
│       ├── middlewares/                   # auth.middleware.ts (JWT/RBAC), error.middleware.ts
│       └── modules/                       # 6 phân hệ: auth-users, pt-bookings, gym-classes,
│                                          # packages-memberships, check-ins, admin-stats
├── frontend/
│   ├── .env.example                       # Mẫu biến môi trường Frontend (VITE_API_URL)
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx & main.tsx
│       ├── types/auth.ts
│       ├── services/api.ts                # Axios instance + tự gắn JWT + getApiErrorMessage
│       ├── contexts/AuthContext.tsx       # Quản lý phiên đăng nhập (/auth/me)
│       ├── components/                    # MainLayout.tsx, ProtectedRoute.tsx
│       └── pages/                         # Login, Dashboard, PtBookings, GymClasses,
│                                          # Packages, CheckIns, AdminStats
├── stress-test/.gitkeep                   # Kịch bản kiểm thử tải concurrency (GĐ 4)
└── docs/
    ├── diagrams/.gitkeep                  # Chứa ảnh ERD, Use Case, Sequence Diagram
    └── De_cuong_Do_an_CSDL_Nhom_11.docx   # Đề cương chi tiết
```

---

## 3. Hướng dẫn Phần A — Chạy & Demo lõi CSDL thuần trên pgAdmin 4

Hệ thống tách riêng **2 database** để việc kiểm thử hiệu năng không xung đột với ứng dụng Web:
- **`gym_booking_db`**: Database thuần dùng để chạy 4 file SQL (`01` → `04`) và benchmark 45.000+ dòng trên pgAdmin 4.
- **`gym_booking_app`**: Database riêng do Prisma quản lý cho Backend & Frontend.

### Thứ tự chạy trên pgAdmin 4 (`gym_booking_db`)
1. Tạo database mới tên `gym_booking_db`.
2. Mở **Query Tool** trên `gym_booking_db` và chạy lần lượt:
   - **`database/01_gym_booking_init.sql`**: Nhấn `F5` chạy toàn bộ để tạo 9 bảng, Extension `btree_gist`, 2 Exclusion Constraints, 5 Triggers, 5 Indexes, 1 Stored Function, 4 Views và dữ liệu mẫu.
   - **`database/02_gym_booking_test_and_demo.sql`**: **Bôi đen từng bài TEST (1 → 8)** rồi nhấn `F5` (không chạy cả file một lúc vì có các test cố tình vi phạm ràng buộc). Riêng **Test 7** cần mở **2 tab Query Tool song song** để xem Pessimistic Locking `FOR UPDATE` chặn vượt sức chứa lớp học.
   - **`database/03_gym_booking_seed_10k.sql`**: Nhấn `F5` chạy toàn bộ để sinh 45.000+ bản ghi giả lập và chạy `ANALYZE`.
   - **`database/04_gym_booking_benchmark.sql`**: Bôi đen từng cặp `[A]` (chưa Index) và `[B]` (có Index) từ Benchmark 1 → 5 để chụp `EXPLAIN (ANALYZE, BUFFERS)`.

---

## 4. Hướng dẫn Phần B — Cài đặt & Chạy ứng dụng Web (`gym_booking_app`)

### Yêu cầu môi trường
- **Node.js** (khuyến nghị LTS v20+) & **npm**
- **PostgreSQL 15 – 19** (đang chạy ở cổng `5432`)
- **Git**

### Bước 1: Thiết lập & Chạy Backend (`backend/`)

1. Tạo file biến môi trường từ file mẫu:
   ```powershell
   cd backend
   Copy-Item .env.example .env
   ```
2. Mở `backend/.env` và chỉnh lại mật khẩu PostgreSQL của máy bạn trong `DATABASE_URL` (giữ nguyên tên DB `gym_booking_app`) và đổi `JWT_SECRET`:
   ```env
   DATABASE_URL="postgresql://postgres:MAT_KHAU_CUA_BAN@localhost:5432/gym_booking_app?schema=public"
   PORT=5000
   JWT_SECRET="chuoi_bi_mat_jwt_cua_ban"
   JWT_EXPIRES_IN="7d"
   FRONTEND_URL="http://localhost:5173"
   ```
3. Cài thư viện, chạy Migration, Seed dữ liệu mẫu và bật server:
   ```powershell
   npm install
   npx prisma migrate dev
   npm run seed
   npm run dev
   ```
   > Nếu DB `gym_booking_app` chưa tồn tại, `npx prisma migrate dev` sẽ tự hỏi tạo mới (chọn `Yes`).

4. Kiểm tra Backend hoạt động: mở trình duyệt hoặc PowerShell gọi `http://localhost:5000/api/health` → trả về `"database": "connected"`.

**Các lệnh hữu ích khác trong `backend/`:**
- `npm run typecheck` — kiểm tra lỗi TypeScript (`tsc --noEmit`)
- `npm run build` — biên dịch ra `dist/`
- `npm run seed` — chạy lại seed (tự bỏ qua nếu đã có `admin@gymutt.vn`)

### Bước 2: Thiết lập & Chạy Frontend (`frontend/`)

Mở một cửa sổ terminal thứ 2 tại thư mục gốc dự án:
```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```
Truy cập ứng dụng tại: **http://localhost:5173**

---

## 5. Tài khoản đăng nhập mẫu (Seed Data)

Toàn bộ tài khoản được tạo bởi `backend/prisma/seed.ts` (mật khẩu đã hash bằng `bcryptjs`) dùng chung mật khẩu **`Password123!`**:

| Vai trò | Họ tên | Email | Mật khẩu | Ghi chú test |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | Trần Văn Dũng | `admin@gymutt.vn` | `Password123!` | Toàn quyền xem lịch PT, lớp học, Check-in, Thống kê Admin |
| **PT** | Nguyễn Minh Khôi | `pt.khoi@gymutt.vn` | `Password123!` | PT #1 — có lớp HIIT (`07:00–08:00`) & lịch PT (`08:00–09:00`) ngày mai |
| **PT** | Lê Thu Hà | `pt.ha@gymutt.vn` | `Password123!` | PT #2 — có lịch PT (`16:00–17:00`) & lớp Yoga (`18:00–19:00`, còn 1/2 chỗ) ngày mai |
| **Member** | Phạm Quốc Bảo | `bao.member@gmail.com` | `Password123!` | Có thẻ Monthly (Active) + thẻ PT 12 buổi (Active) + 1 lịch PT với PT Khôi |
| **Member** | Vũ Ngọc Anh | `anh.member@gmail.com` | `Password123!` | Có thẻ Tập nhóm 2 buổi (đã check-in 1 buổi, còn 1 buổi) + đăng ký lớp Yoga |
| **Member** | Đỗ Gia Huy | `huy.member@gmail.com` | `Password123!` | Có thẻ PT 1 buổi (đã đặt 1 lịch với PT Hà) + thẻ Monthly |
| **Member** | Hoàng Hải Yến | `yen.member@gmail.com` | `Password123!` | Có thẻ Monthly đã hết hạn (`Expired`) để test chặn đặt lịch |

> Trên màn hình `/login` có sẵn 3 nút **Điền nhanh tài khoản demo** cho `Admin`, `PT Khôi` và `Hội viên Bảo`.

---

## 6. Hiện trạng các Module & Phân công 5 thành viên

| Phân hệ | Thành viên phụ trách | Trạng thái hiện tại | Thư mục BE / FE |
| :--- | :--- | :--- | :--- |
| **Đặt lịch PT 1-1** (`pt_bookings`) | **Trần Văn Dũng** | **API mẫu hoàn chỉnh** + Bảng lịch & Hủy lịch thật (chờ gắn FullCalendar) | `backend/src/modules/pt-bookings/`<br>`frontend/src/pages/PtBookingsPage.tsx` |
| **Lớp học nhóm** (`gym_classes`, `class_registrations`) | **Hoàng Minh Tuyền** | **API mẫu hoàn chỉnh** + Giao diện danh sách lớp từ View `v_class_fill_rate` (chờ gắn nút đăng ký) | `backend/src/modules/gym-classes/`<br>`frontend/src/pages/GymClassesPage.tsx` |
| **Tài khoản & RBAC** (`users`, `pt_profiles`) | **Nguyễn Duy Minh** | **Đã xong** `/login` & `/me` thật + Trang Login; còn lại skeleton TODO | `backend/src/modules/auth-users/`<br>`frontend/src/pages/LoginPage.tsx` |
| **Điểm danh** (`check_ins`) | **Nguyễn Duy Minh** | Skeleton TODO (routes, controller, service, page) | `backend/src/modules/check-ins/`<br>`frontend/src/pages/CheckInsPage.tsx` |
| **Gói tập, Thẻ & Thanh toán** (`packages`, `memberships`, `payments`) | **Nguyễn Huyền Trang** | Skeleton TODO (routes, controller, service, page) | `backend/src/modules/packages-memberships/`<br>`frontend/src/pages/PackagesPage.tsx` |
| **Thống kê Admin & QA** (`admin-stats`) | **Đinh Tuấn Tài** | Skeleton TODO (routes, controller, service, page) | `backend/src/modules/admin-stats/`<br>`frontend/src/pages/AdminStatsPage.tsx` |

### Các API Endpoint đã chạy thật hiện tại

| Method | Endpoint | Quyền | Chức năng |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Kiểm tra kết nối Backend & PostgreSQL |
| `POST` | `/api/auth/login` | Public | Đăng nhập, trả JWT token & thông tin user |
| `GET` | `/api/auth/me` | Đã đăng nhập | Lấy thông tin tài khoản hiện tại |
| `GET` | `/api/pt-bookings` | Đã đăng nhập | Danh sách lịch đặt PT (tự lọc theo quyền Member/PT/Admin) |
| `GET` | `/api/pt-bookings/pt/:ptId/schedule` | Đã đăng nhập | Lấy các khung giờ bận của PT (cả 1-1 và lớp nhóm) |
| `POST` | `/api/pt-bookings` | `Member`, `Admin` | Đặt lịch PT (`$transaction` + `FOR UPDATE` + Raw SQL `INSERT`; trùng giờ trả `409`) |
| `PATCH` | `/api/pt-bookings/:id/cancel` | `Member`, `PT`, `Admin` | Hủy lịch đặt PT (`Pending`/`Confirmed` → `Cancelled`) |
| `GET` | `/api/gym-classes` | Public | Danh sách lớp nhóm đọc từ SQL View `v_class_fill_rate` |
| `GET` | `/api/gym-classes/:id` | Public / Auth | Chi tiết lớp nhóm (Admin/PT xem thêm danh sách học viên) |
| `POST` | `/api/gym-classes` | `Admin` | Tạo lớp nhóm mới (Trigger 3B chặn trùng lịch với PT 1-1) |
| `POST` | `/api/gym-classes/:id/register` | `Member`, `Admin` | Đăng ký lớp qua `SELECT fn_register_gym_class($1, $2)` |
| `PATCH` | `/api/gym-classes/:id/cancel-registration` | `Member`, `Admin` | Hủy đăng ký lớp nhóm |

---

## 7. Quy ước Git & Lưu ý kỹ thuật bắt buộc

1. **Nhánh Git:**
   - `main`: Bản ổn định để báo cáo và demo (không push trực tiếp).
   - `dev`: Nhánh tích hợp chung của cả nhóm.
   - `feat/<ten>-<chuc-nang>`: Nhánh code tính năng (VD: `feat/minh-check-ins`, `feat/trang-packages`). Code xong tạo Pull Request vào `dev`.
2. **Giữ nguyên Prisma v6:** Tuyệt đối **không nâng cấp** `prisma` và `@prisma/client` lên v7/v8.
3. **Chống Prisma Drift ở Migration 3+:** Vì 3 Partial Index (`idx_pt_bookings_pt_time_active`, `idx_gym_classes_start_time_scheduled`, `idx_payments_paid_at_paid`) được tạo bằng Custom SQL trong Migration 2, mọi người khi tạo Migration mới **bắt buộc** chạy `npx prisma migrate dev --name <ten> --create-only`, kiểm tra file `migration.sql` (xóa nếu Prisma tự sinh lệnh `DROP INDEX` 3 Partial Index này) rồi mới chạy `npx prisma migrate dev`.
4. **Bảo mật & File tạm:** Tuyệt đối không commit `.env`, `node_modules/`, `dist/` lên Git.
