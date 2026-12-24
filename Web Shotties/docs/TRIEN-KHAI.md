# Triển khai SHOTTIES lên Vercel (khuyến nghị) hoặc Render

Đã kiểm tra trong môi trường phát triển: `next build` production thành công, toàn bộ bộ test đầu-cuối qua ở chế độ production (`next start`), font PDF có trong gói triển khai. CHƯA kiểm tra trên Vercel hay Render thật (cần tài khoản của bạn), nên hãy làm theo checklist ở cuối để xác nhận.

Lưu ý gói miễn phí (xem lại trang giá của từng dịch vụ vì thay đổi thường xuyên): Vercel Hobby dành cho dự án phi thương mại. Render gói web miễn phí tự ngủ khi không có truy cập, nên webhook thanh toán đến lúc server đang ngủ có thể bị chậm hoặc lỡ; đừng dùng Render miễn phí để nhận tiền thật.

## 1. Đưa mã lên GitHub
1. Tạo repo riêng tư trên GitHub, đẩy thư mục dự án lên.
2. KIỂM TRA không đẩy `.env.local` (đã nằm trong `.gitignore`; file này có số tài khoản ngân hàng của bạn). Chạy `git status` trước khi commit và chắc chắn `.env.local` không xuất hiện.

## 2. Database trên Neon
1. Tạo project PostgreSQL trên neon.tech.
2. Neon có hai chuỗi kết nối: trực tiếp (direct) và qua pooler. Dùng chuỗi trực tiếp để dựng bảng ở bước 3; dùng chuỗi pooled cho ứng dụng trên Vercel (kiểm tra tài liệu Neon nếu gặp lỗi kết nối). Cả hai đều có `?sslmode=require`.

## 3. Dựng bảng và dữ liệu mẫu (chạy trên máy bạn, một lần)
Đặt `DATABASE_URL` (chuỗi trực tiếp) và `ADMIN_EMAIL` (Gmail của bạn) vào `.env.local`, rồi:
```
npm install
npm run db:push
npm run db:seed
```
`db:push` tạo toàn bộ bảng; `db:seed` tạo 8 thể loại và 3 sự kiện mẫu, cấp quyền Admin cho `ADMIN_EMAIL`. Xóa sự kiện mẫu sau khi thử nếu bạn không muốn hiển thị.

## 4. Vercel
1. vercel.com, Add New Project, chọn repo. Framework tự nhận Next.js. Không cần đổi lệnh build (`postinstall` tự chạy `prisma generate`).
2. Environment Variables (Production):

| Biến | Giá trị |
|---|---|
| `DATABASE_URL` | chuỗi kết nối Neon (pooled) |
| `SESSION_SECRET` | chuỗi ngẫu nhiên dài, tạo bằng `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `APP_URL` | địa chỉ website, ví dụ `https://ten-ban.vercel.app` (đặt sau khi biết domain, rồi Redeploy) |
| `GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | OAuth Client ID |
| `BANK_BIN`, `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_LABEL` | thông tin tài khoản nhận tiền VietQR |
| `PAYMENT_WEBHOOK_SECRET` | khóa API của SePay (nếu dùng) |
| `CRON_SECRET` | chuỗi ngẫu nhiên, dùng cho cron-job.org |
| `PAYMENT_MODE` | `demo` khi thử nghiệm; XÓA hoặc để trống khi nhận tiền thật (tắt nút thanh toán thử) |
| Tùy chọn | `CLOUDINARY_*`, `SMTP_*` và `MAIL_FROM`, `GROQ_API_KEY` và `GROQ_MODEL`, `VNPAY_*`, `SUPPORT_EMAIL`, `SUPPORT_PHONE`, `TURNSTILE_*` |

3. Deploy. Mở `https://<domain>/api/health`, kết quả đúng là `{"ok":true,"db":true}`.

## 5. Sau khi có domain
- Google Cloud Console, OAuth Client: thêm `https://<domain>` vào Authorized JavaScript origins.
- SePay: webhook `https://<domain>/api/payments/sepay` (xem docs/HUONG-DAN-CHAY.md).
- VNPay: IPN `https://<domain>/api/payments/vnpay/ipn` (xem docs/HUONG-DAN-CHAY.md).
- cron-job.org: tạo 2 job kiểu POST, thêm header `x-cron-secret` (cùng giá trị `CRON_SECRET` trên Vercel). `/api/cron/expire` chạy mỗi 30 phút; `/api/cron/remind` chạy mỗi giờ vào phút 00. Chạy dày hơn sẽ khiến Neon gói miễn phí tốn giờ tính toán nhiều hơn.

## 6. Thay thế: Render
1. New Web Service từ repo. Runtime Node. Build command `npm install && npm run build`, start command `npm start`. Có sẵn `render.yaml` để tham khảo.
2. Đặt các biến môi trường giống bảng trên. Render đặt cổng qua biến `PORT`, `next start` tự dùng.
3. Không dùng Postgres miễn phí của Render cho dữ liệu thật (có thời hạn); dùng Neon.

## Checklist xác nhận sau triển khai
1. `/api/health` trả `ok: true, db: true`.
2. Trang chủ hiện 3 sự kiện mẫu, `/events` lọc được.
3. Đăng nhập Google bằng `ADMIN_EMAIL`, vào Quản trị thấy các mục.
4. Đăng ký tài khoản email thứ hai, mua vé bằng thanh toán thử (khi `PAYMENT_MODE=demo`), vào Vé của tôi, tải PDF (kiểm tra có dấu tiếng Việt).
5. `curl -X POST -H "x-cron-secret: <CRON_SECRET>" https://<domain>/api/cron/expire` trả `{"expired":0}`.
6. Chỉ sau các bước trên mới thử tiền thật với số tiền nhỏ: đổi `PAYMENT_MODE`, cấu hình SePay, quét QR, kiểm tra vé xuất hiện.

## Lưu ý thêm (đợt 2)
- Trang Điều khoản, Bảo mật, Hoàn vé là BẢN MẪU mô tả đúng cách hệ thống hoạt động; hãy nhờ tư vấn pháp lý rà soát và chỉnh trước khi bán vé thật, rồi bỏ dòng cảnh báo trong ba file `src/app/terms`, `privacy`, `refund-policy`.
- Camera quét vé của Staff chỉ hoạt động trên HTTPS (Vercel có sẵn) hoặc localhost. Trình duyệt không có BarcodeDetector (Safari trên iPhone) dùng thư viện jsQR; đã kiểm thử bằng camera giả trong Chromium, chưa thử trên iPhone thật.
- API ghi (POST, PUT, PATCH, DELETE) từ trình duyệt phải cùng nguồn gốc (`src/middleware.ts`); webhook và cron được miễn vì dùng khóa bí mật. Chưa đặt Content-Security-Policy vì dễ làm hỏng Google đăng nhập, Turnstile và ảnh Cloudinary; nếu cần, hãy thử CSP ở chế độ báo cáo trước.

## Nâng cấp lên v27
- Chạy `npm run db:push` với `DATABASE_URL` của database đang dùng TRƯỚC khi triển khai mã mới (thêm bảng `PendingRegistration`; sao lưu trước). Thiếu bảng này thì đăng ký có xác minh email sẽ lỗi.
- Muốn bật xác minh email: đặt `SMTP_*`, `MAIL_FROM` và `APP_URL`, rồi tự đăng ký thử một email thật. Kiểm tra trạng thái ở Admin → Cài đặt.

## Nâng cấp lên v23
- Database đã có dữ liệu: chạy `npm run db:push` với `DATABASE_URL` của database đó TRƯỚC khi triển khai mã mới (thêm bảng `NewsletterSubscriber`; nên sao lưu trước, và đọc kỹ nếu Prisma cảnh báo mất dữ liệu, đừng chấp nhận). Thiếu bảng này thì đăng ký nhận tin và trang /admin/newsletter sẽ lỗi.
- `APP_URL` cần có để thư đăng ký nhận tin và CSV có liên kết hủy.

## Cài app Check-in cho nhân viên (PWA)
Cần HTTPS (Vercel có sẵn).
1. Android (Chrome): mở `https://<domain>/staff`, bấm "Cài app Check-in vào máy" nếu nút hiện ra, hoặc dùng menu của Chrome.
2. iPhone (Safari): mở `/staff`, bấm Chia sẻ, chọn "Thêm vào MH chính".
3. Mở app, đăng nhập, cho phép camera. Nên dùng đăng nhập email và mật khẩu; đăng nhập Google trong app đã cài chưa được kiểm tra. Tài khoản chỉ có Google có thể tạo mật khẩu ở Tài khoản, Hồ sơ.
4. Thử quét một vé thử trên đúng máy sẽ dùng trước ngày diễn. App cần mạng để check-in.

## Nhận tiền thật qua tài khoản TPBank
CẢNH BÁO: khi `PAYMENT_MODE=demo`, người mua bấm "Thanh toán thành công" là có vé mà KHÔNG trả tiền. Không bán thật ở chế độ này.
1. Trên Vercel hoặc Render, đặt `BANK_BIN=970423` và `BANK_ACCOUNT_NO` (`.env.local` không được triển khai theo mã).
2. Liên kết tài khoản TPBank với SePay (kiểm tra SePay còn hỗ trợ loại tài khoản của bạn), tạo webhook `https://<domain>/api/payments/sepay` theo docs/HUONG-DAN-CHAY.md, đặt `PAYMENT_WEBHOOK_SECRET`. Không có webhook thì tiền vào nhưng đơn không tự xác nhận.
3. Xóa `PAYMENT_MODE=demo` (đặt `vietqr`) rồi triển khai lại.
4. Chuyển thử một khoản nhỏ: kiểm tra số tiền, nội dung điền sẵn, đơn tự xác nhận và vé xuất hiện.

## v25: cổng thanh toán và đăng nhập Facebook
Đặt biến môi trường trên máy chủ (mẫu trong `.env.example`). `APP_URL` phải là địa chỉ HTTPS công khai thật, vì các địa chỉ dưới đây được tạo từ nó.

| Dịch vụ | Biến | Địa chỉ nhận kết quả |
|---|---|---|
| MoMo | `MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY` | gửi kèm mỗi giao dịch: `/api/payments/momo/ipn` |
| ZaloPay | `ZALOPAY_APP_ID`, `ZALOPAY_KEY1`, `ZALOPAY_KEY2` | gửi kèm mỗi giao dịch: `/api/payments/zalopay/callback` |
| OnePAY | `ONEPAY_MERCHANT`, `ONEPAY_ACCESS_CODE`, `ONEPAY_HASH_KEY` (hex) | IPN: `/api/payments/onepay/ipn` (đăng ký với OnePAY) |
| Facebook | `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | Redirect URI: `/api/auth/facebook/callback` (khai trong Meta for Developers) |

- Để trống `MOMO_ENDPOINT`, `ZALOPAY_ENDPOINT`, `ONEPAY_URL` là dùng môi trường thử. Chỉ đổi sang địa chỉ thật khi đã có hợp đồng merchant và đã thử sandbox đạt.
- Không đặt `FACEBOOK_GRAPH_URL`, `FACEBOOK_DIALOG_URL` trên máy chủ thật (chỉ dùng khi kiểm thử).
- Facebook: trước khi cho người ngoài nhóm phát triển dùng, đọc yêu cầu hiện hành của Meta để chuyển ứng dụng sang Live (chính sách bảo mật, hướng dẫn xóa dữ liệu, quyền `email`).
- ZaloPay: trang quay về không tự xác nhận đơn, chỉ chờ callback. Chạy ở localhost thì callback không tới được, nên đơn không tự xác nhận.
- ZaloPay yêu cầu thời hạn tối thiểu 300 giây. Tiền đến sau hạn giữ vé sẽ nằm ở mục "cần kiểm tra".

### Danh sách thử với sandbox thật (chưa làm)
Với từng cổng: tạo được trang trả tiền; trả thành công thì có đúng 1 vé; hủy giữa chừng thì không có vé; xem log máy chủ thấy IPN/callback được nhận. Nếu cổng báo sai chữ ký, đối chiếu thứ tự trường trong `src/lib/momo.ts`, `zalopay.ts`, `onepay.ts` với tài liệu cổng cấp cho bạn. Riêng OnePAY, mình dựa vào tài liệu tích hợp bản 2021 và mã mẫu cộng đồng (cách giải mã khóa hex), nên cần đối chiếu kỹ nhất.
