# Anfarm — Website Đặt Hàng Hạt Macca & Granola

Ứng dụng web bán hàng đơn giản, hiện đại viết bằng **Next.js (App Router) + Tailwind CSS + Supabase**, sử dụng giao diện tiếng Việt với tông màu ấm áp tự nhiên (kem, nâu hạt, xanh lá nhạt).

## 1. Cấu trúc chính

- **Trang chủ (`/`)**: Trang đặt hàng cho khách (`src/components/Storefront.tsx`)
  - Hiển thị 2 sản phẩm: **Hạt Macca Kbang (Hộp 500g - 135.000đ)** và **Granola Siêu Hạt (Hộp 500g - 155.000đ)**.
  - Tăng/giảm số lượng, tự động tính thành tiền từng món và tổng tiền VNĐ.
  - Form đặt hàng lưu trực tiếp lên Supabase kèm thông báo đặt hàng thành công & tóm tắt đơn.
- **Trang quản lý (`/admin`)**: Trang quản lý đơn hàng cho chủ shop (`src/components/AdminDashboard.tsx`)
  - Yêu cầu mật khẩu truy cập (mặc định `123456`, cấu hình trong `.env.local` qua `NEXT_PUBLIC_ADMIN_PASSWORD`).
  - Bảng đơn hàng sắp xếp mới nhất lên đầu, tự động đếm **Số lượt mua** theo số điện thoại khách hàng (ví dụ: `Lần mua thứ 3`).
  - Đổi **Tình trạng ship** trực tiếp trên từng dòng (`Chờ xác nhận`, `Đang giao`, `Hoàn tất`, `Đã hủy`), lọc theo trạng thái và tìm kiếm theo tên/SĐT/mã đơn.

## 2. Chỉnh sửa giá & sản phẩm

Mở file `src/config/products.ts` và chỉnh trực tiếp giá trị `price` (đơn vị VNĐ) hoặc mô tả sản phẩm.

## 3. Tạo bảng trên Supabase

1. Đăng nhập [Supabase Dashboard](https://supabase.com/dashboard) và chọn dự án của bạn.
2. Vào **SQL Editor** → **New query**.
3. Copy toàn bộ nội dung trong file `supabase/schema.sql` và bấm **Run**.

## 4. Chạy ứng dụng trên máy (Local)

```bash
npm install
npm run dev
```

Sau đó mở trình duyệt tại `http://localhost:3000` (trang đặt hàng) và `http://localhost:3000/admin` (trang quản lý).
