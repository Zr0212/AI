# Hướng dẫn triển khai thư mục Dự án AI lớp 6 (GitHub Pages + Google Sheets)

Toàn bộ tài nguyên dự án được tổ chức thành **nhiều trang tách biệt, rõ ràng** trong thư mục `du-an-ai-lop-6/`:

```text
du-an-ai-lop-6/
├── index.html              ← Trang chủ dự án gọn thoáng (Hero + 4 cổng chức năng + chọn nhanh 8 phiếu)
├── yeu-cau.html            ← Trang Yêu cầu, 7 câu hỏi cốt lõi, 11 nội dung, Lộ trình Gantt & Thang điểm 10
├── san-pham-mau.html       ← Trang Triển lãm 4 mẫu trực quan (Poster A4, Mind map nhánh cong, Storyboard 6 khung, Live AI)
├── danh-sach-phieu.html    ← Trang Danh mục 8 phiếu (A–H), ấn từng phiếu mở sang tab mới
├── phieu.html              ← Trang Điền & Nộp phiếu theo Lớp / Nhóm (hỗ trợ ?lop=6A1&phieu=A)
├── quan-ly.html            ← Trang Quản lý hệ thống dành cho Giáo viên (Tổng quan, Lớp, Nhóm, Xem & Chấm phiếu)
├── slides.html             ← Bộ 37 slide trình chiếu bài giảng
├── google-apps-script.gs   ← Mã mẫu Google Apps Script để dán vào Google Sheets
├── HUONG_DAN_CAI_DAT.md    ← Tài liệu hướng dẫn này
└── assets/
    ├── style.css           ← Hệ thống giao diện dùng chung (phong cách Startup pastel)
    ├── config.js           ← Cấu hình dùng chung (dán URL Google Sheets tại đây — KHÔNG chứa mật khẩu)
    └── worksheets.js       ← Dữ liệu chuẩn 8 phiếu phụ lục A–H
```

---

## Cài đặt lưu dữ liệu vào Google Sheets & Bảo mật mật khẩu GV (5 phút)

### Bước 1: Tạo Google Sheets & dán Apps Script
1. Mở [sheets.new](https://sheets.new) để tạo bảng tính mới (ví dụ: `He_Thong_Du_An_AI_Lop_6`).
2. Vào **Tiện ích mở rộng (Extensions)** → **Apps Script**.
3. Xóa mã mẫu, copy nội dung file `google-apps-script.gs` dán vào trình soạn thảo Apps Script.
4. **Đổi mật khẩu bí mật của bạn ngay trên Google Apps Script:**
   Tìm dòng `const TEACHER_KEY = "DOI_MAT_KHAU_BI_MAT_CUA_BAN";` và đổi thành mật khẩu riêng của Thầy/Cô.
   > **Lưu ý bảo mật:** Chỉ đổi mật khẩu trực tiếp trên Google Apps Script, **không** ghi mật khẩu thật vào file đẩy lên GitHub. Nhờ vậy kho GitHub công khai hoàn toàn không lộ mật khẩu giáo viên!
5. Bấm **Lưu (Ctrl+S)**.

### Bước 2: Triển khai thành Web App
1. Bấm **Triển khai (Deploy)** → **Tùy chọn triển khai mới (New deployment)** → chọn **Ứng dụng web (Web app)**.
2. Chọn đúng 2 thiết lập:
   - **Thực thi với tư cách (Execute as):** `Tôi (Me)`
   - **Ai có quyền truy cập (Who has access):** `Bất kỳ ai (Anyone)`
3. Bấm **Triển khai**, cấp quyền tài khoản Google, rồi copy **URL ứng dụng web** (kết thúc bằng `/exec`).

### Bước 3: Dán URL vào `assets/config.js` và đẩy lên GitHub
1. Mở `du-an-ai-lop-6/assets/config.js` và dán URL vào `SCRIPT_URL`:
   ```js
   SCRIPT_URL: "https://script.google.com/macros/s/AKfycb.../exec",
   ```
2. Đẩy thư mục lên GitHub Pages là hoàn tất!
