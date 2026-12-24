# Hướng dẫn chạy SHOTTIES lần đầu (miễn phí)

Yêu cầu: Node.js 20 trở lên, trình duyệt Chrome (cookie đăng nhập dùng cờ Secure, Chrome chấp nhận trên localhost).

## 1. Cài thư viện
```
npm install
```

## 2. Tạo database miễn phí trên Neon
1. Vào neon.tech, tạo project PostgreSQL.
2. Copy chuỗi kết nối (dạng `postgresql://...?sslmode=require`).
Hoặc dùng Docker: `docker compose up -d` nếu bạn có file docker-compose của Postgres.

## 3. Điền `.env.local`
Prisma CLI không đọc `.env.local`, nên các lệnh `npm run db:*` bên dưới đã được cấu hình để đọc file này.
- `DATABASE_URL`: chuỗi kết nối Neon.
- `SESSION_SECRET`: tạo bằng `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `ADMIN_EMAIL`: Gmail của bạn (seed sẽ cấp quyền Admin cho email này).
- `PAYMENT_MODE=demo` để dùng nút thanh toán thử.
- `GOOGLE_CLIENT_ID` và `NEXT_PUBLIC_GOOGLE_CLIENT_ID` đã điền sẵn từ dự án cũ.
- Tùy chọn: Cloudinary (upload ảnh và giấy tờ), SMTP (email), GROQ (chatbot), SUPPORT_EMAIL, SUPPORT_PHONE.

## 4. Dựng bảng và dữ liệu mẫu
```
npm run db:generate
npm run db:push
npm run db:seed
```

## 5. Cho phép Google đăng nhập trên máy bạn
Google Cloud Console, mục Credentials, mở OAuth Client đang dùng, thêm `http://localhost:3000` vào Authorized JavaScript origins. Khi deploy, thêm cả domain Vercel.

## 6. Chạy
```
npm run dev
```
Mở http://localhost:3000.

## 7. Thử các luồng chính
1. Đăng nhập Google bằng `ADMIN_EMAIL`, vào Quản trị.
2. Dùng tài khoản Gmail khác: vào Trở thành Organizer, gửi hồ sơ. Admin duyệt ở Nhà tổ chức. Đăng xuất rồi đăng nhập lại.
3. Organizer: gửi địa điểm (Admin duyệt), tạo sự kiện qua wizard. Admin duyệt rồi Publish.
4. Admin cấp STAFF cho một Gmail (mục Cấp vai trò ở trang Quản trị), gán vào sự kiện.
5. Customer mua vé, chọn Thanh toán thành công (chế độ demo), vào Vé của tôi, tải PDF.
6. Staff mở Check-in, nhập mã vé hoặc quét QR.

## 8. Chạy test
`npm test` chạy test đơn vị. Test nghiệp vụ cần `TEST_DATABASE_URL` (một database riêng, đã `db push`). Hoặc đẩy lên GitHub, workflow `.github/workflows/test.yml` tự dựng PostgreSQL và chạy.

## Nếu gặp lỗi
Dán nguyên thông báo lỗi (lệnh nào, dòng nào) cho người hỗ trợ. Lỗi hay gặp: thiếu `DATABASE_URL`, chưa chạy `db:generate`, Google báo `origin_mismatch` (chưa thêm localhost vào Authorized JavaScript origins), đăng nhập xong vẫn như chưa đăng nhập (dùng Safari hoặc truy cập bằng IP thay vì localhost).

## Nhận thanh toán tự động bằng SePay (tùy chọn)
Định dạng webhook dưới đây đối chiếu với tài liệu developer.sepay.vn; phần này đã kiểm thử bằng dữ liệu mô phỏng, chưa thử với SePay thật.
1. Đăng ký SePay, liên kết tài khoản ngân hàng nhận tiền của bạn (kiểm tra SePay có hỗ trợ ngân hàng của bạn, gói miễn phí và điều kiện đăng ký trên trang của họ).
2. Trong my.sepay.vn, mục WebHooks, thêm webhook: URL `https://<domain>/api/payments/sepay`, kiểu chứng thực API Key, Content-Type JSON.
3. Đặt cùng chuỗi API Key đó vào biến `PAYMENT_WEBHOOK_SECRET` (trên Vercel và `.env.local`). Hệ thống kiểm tra header `Authorization: Apikey <khóa>`.
4. Nội dung chuyển khoản của khách là mã đơn (dạng SHT...). Hệ thống chỉ nhận tiền vào, khớp mã đơn và đúng số tiền; sai số tiền hoặc đến sau khi hết hạn thì vào mục Thanh toán cần kiểm tra để Admin xử lý.
SePay có môi trường thử nghiệm my.dev.sepay.vn; theo tài liệu cần liên hệ SePay để kích hoạt tài khoản.

## Thanh toán qua VNPay (tùy chọn)
Phần này viết theo nhiều nguồn tài liệu thống nhất nhưng CHƯA đối chiếu với vector chữ ký chính thức của VNPay và CHƯA thử với sandbox thật. Hãy thử bằng tài khoản sandbox trước khi dùng.
1. Đăng ký tài khoản sandbox miễn phí tại sandbox.vnpayment.vn/devreg, nhận `vnp_TmnCode` và `vnp_HashSecret` qua email.
2. Điền `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, và `APP_URL` (địa chỉ công khai của website, ví dụ https://ten-ban.vercel.app) vào biến môi trường. `VNPAY_URL` để trống sẽ dùng địa chỉ sandbox; khi chạy thật hãy đặt theo địa chỉ production VNPay cấp.
3. Trong trang quản trị VNPay, đặt URL IPN là `https://<domain>/api/payments/vnpay/ipn`. Return URL do hệ thống tự gửi: `https://<domain>/payment/vnpay-return`. IPN không gọi được vào localhost; khi chạy trên máy bạn, trang quay về vẫn xác nhận đơn sau khi kiểm tra chữ ký.
4. Khi đã cấu hình, trang thanh toán của đơn hiện thêm nút "Thanh toán qua VNPay". Chưa cấu hình thì nút không hiện.
5. Mỗi lần bấm thanh toán tạo mã tham chiếu mới (mã đơn kèm mã lần thử), nên thử lại sau khi thất bại không bị trùng.

## Dữ liệu để kiểm thử
`npm run db:demo` chạy seed rồi tạo tài khoản Admin, Organizer, Staff, 2 khách (đuôi `@shotties.test`), 4 nghệ sĩ hư cấu, 1 concert mẫu nhiều khu (SHOTTIES Showcase), phân công soát vé và vài đơn đã thanh toán thử. Mật khẩu được in ra Terminal; muốn tự đặt thì thêm `DEMO_PASSWORD` (ít nhất 10 ký tự) vào `.env.local`. Không có `ADMIN_EMAIL` thì tạo `admin@shotties.test`.
Chỉ dùng cho bản demo: doanh thu mẫu (mã giao dịch bắt đầu bằng `DEMO-`) được tính vào báo cáo. Trước khi dùng thật, khóa các tài khoản `@shotties.test`.
