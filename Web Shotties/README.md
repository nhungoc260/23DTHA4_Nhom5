# SHOTTIES (bản lõi)
Đã có: schema PostgreSQL gọn, đăng nhập Google (chuyển từ dự án cũ), tạo URL QR VietQR, webhook thanh toán idempotent, chatbot Groq chỉ đọc.
CHƯA có: giao diện các trang, Organizer/Admin/Staff, đặt và giữ vé, seed, PDF, check-in, hàng chờ. Xem tài liệu sprint.
Chưa chạy thử: cần `npm install`, điền `.env.local`, `npx prisma migrate dev`.
1. Google: thêm domain SHOTTIES (localhost:3000 và domain Vercel) vào "Authorized JavaScript origins" của OAuth Client trong Google Cloud Console.
2. BANK_BIN=970423 là mã TPBank theo trí nhớ, hãy đối chiếu danh sách VietQR.
3. Webhook: POST /api/payments/webhook, header x-webhook-secret, body {transactionId, amountVnd, content}.

## Bản v2 (thêm)
Seed (`npx prisma db seed`, đặt ADMIN_EMAIL = Gmail của bạn), trang chủ đọc sự kiện từ DB, đặt vé có giữ 10 phút và cập nhật tồn kho có điều kiện (không oversell), giới hạn vé mỗi tài khoản, trang /pay/[mã đơn] (QR VietQR + đếm ngược + tự cập nhật), Demo Payment (PAYMENT_MODE=demo), cron hết hạn POST /api/cron/expire (header x-cron-secret).
Test nhanh: đăng nhập Google, bấm Mua vé, chọn "Thanh toán thành công" -> vé được tạo trong bảng Ticket.
Chưa có: ngày mở bán/đóng bán, trang vé và QR vé, PDF, check-in Staff, Organizer/Admin, chatbot UI, chỉnh thiết kế đầy đủ.

## Bản v3 (thêm)
- /tickets: vé của tôi với QR (token ngẫu nhiên, tạo ở server).
- /staff: quét QR bằng camera (BarcodeDetector, Chrome/Android) hoặc nhập mã; kết quả xanh/đỏ; check-in nguyên tử, lưu bảng CheckIn; Staff chỉ check-in được sự kiện được phân công.
- /organizer: gửi sự kiện (trạng thái PENDING_APPROVAL), chỉ thấy sự kiện của mình.
- /admin: duyệt, từ chối (bắt buộc lý do), publish, cấp vai trò, phân công Staff; có AuditLog. Role luôn đọc lại từ DB.
- Quy trình thử: đặt ADMIN_EMAIL và seed -> đăng nhập Google bằng Gmail Admin -> /admin cấp ORGANIZER và STAFF cho 2 Gmail khác -> Organizer gửi sự kiện -> Admin duyệt và publish, gán Staff -> Customer mua vé (Demo) -> Staff quét.
- Sau khi pull bản này chạy lại: npm install, npx prisma migrate dev.
Chưa có: wizard nhiều bước, venue/stage/zone, ngày mở bán, PDF vé, báo cáo và biểu đồ, thông báo, giao diện chatbot, hàng chờ ảo, đăng ký Organizer có hồ sơ, giao diện Dark Cyber Aura đầy đủ.

## Bản v4: giao diện
Design tokens + base style trong globals.css, Logo, Header responsive theo vai trò, trang chủ có hero, tìm kiếm, lọc thành phố, thẻ sự kiện; trang /events/[slug]; đăng xuất. Xem docs/design-decisions.md. Chưa kiểm tra bằng trình duyệt thật.

## Bản v5
Chatbot widget, wizard tạo sự kiện 4 bước (+ upload poster Cloudinary), sidebar Admin/Organizer, nhật ký có phân trang, skeleton, thanh đặt vé mobile, FAQ, Liên hệ (đọc SUPPORT_EMAIL, SUPPORT_PHONE). Cần chạy lại: npm install, npx prisma migrate dev. Chưa có: trang Nghệ sĩ (cần model Artist), zone/venue/stage, báo cáo, PDF vé, hàng chờ ảo.

## Bản v6
Báo cáo: /admin/reports (số liệu từ PostgreSQL, biểu đồ doanh thu 14 ngày, sự kiện bán chạy, xuất CSV), /organizer/reports (chỉ dữ liệu của mình, tỷ lệ bán và check-in, xuất danh sách người tham dự CSV). Doanh thu theo sự kiện = vé bán x giá vé hiện tại. Doanh thu theo ngày = tổng Payment SUCCESS theo giờ Việt Nam. Chưa có: venue/stage/zone, PDF vé, hàng chờ ảo, thông báo, trang Nghệ sĩ, quản lý người dùng.

## Bản v7
Hàng chờ ảo (lưu PostgreSQL, tự nới theo thời gian từ giờ mở bán, lượt vào có hiệu lực 15 phút), giờ mở bán, giới hạn 3 đơn chờ thanh toán mỗi sự kiện, CAPTCHA Turnstile tùy chọn, quản lý người dùng (khóa/mở khóa, tìm kiếm, phân trang), thông báo trong web (thanh toán thành công, duyệt sự kiện, phân công Staff). Chưa gửi email. Chạy lại: npm install, npx prisma migrate dev. Chưa có: venue/stage/zone, PDF vé, trang Nghệ sĩ, đăng ký Organizer có hồ sơ, test tự động.

## Bản v8
PDF vé (font Be Vietnam Pro nhúng, QR token, chỉ chủ vé tải được, nút ở /tickets và trang thanh toán thành công), Địa điểm (Venue): Organizer chọn hoặc gửi địa điểm mới chờ Admin duyệt, kiểm tra tổng vé không vượt sức chứa, không publish được sự kiện khi địa điểm chưa duyệt, trang /admin/venues. Chạy lại: npm install, npx prisma migrate dev. Chưa có: stage/zone/sơ đồ ghế, trang Nghệ sĩ, đăng ký Organizer có hồ sơ, test tự động, email.

## Bản v8
Khu vực (EventZone): wizard 5 bước, mỗi loại vé gắn một khu, backend chặn tổng vé vượt sức chứa khu và tổng sức chứa vượt địa điểm; sơ đồ khu vực trên trang sự kiện. Địa điểm (Venue): Organizer gửi (/organizer/venues), Admin duyệt (/admin/venues), chỉ địa điểm đã duyệt chọn được. Chạy lại: npm install, npx prisma migrate dev. Seed chỉ gắn khu cho sự kiện tạo mới. Chưa có: sơ đồ ghế (Seat), stage riêng, PDF vé, trang Nghệ sĩ, test tự động.

## Bản v8.1
Sửa lỗi thật khi kiểm tra: schema.prisma viết generator, datasource và enum trên một dòng (Prisma không chấp nhận). Đã chuyển sang nhiều dòng. Mô hình và quan hệ đã qua bộ kiểm tra schema; chưa chạy được prisma generate và migrate trong môi trường kiểm tra nên kiểu TypeScript của Prisma chưa được xác minh.

## Bản v9
PDF vé (src/lib/ticketPdf.ts, GET /api/tickets/[code]/pdf, chỉ chủ vé tải được), font Be Vietnam Pro (OFL, assets/fonts/OFL.txt). Test: `npm test` chạy test đơn vị (csv, VietQR, PDF). Test nghiệp vụ (oversell đồng thời, webhook lặp, sai số tiền, hết hạn) cần PostgreSQL riêng: đặt TEST_DATABASE_URL rồi `npx prisma db push` và `npm test`; hoặc đẩy lên GitHub, workflow .github/workflows/test.yml tự chạy với Postgres. /api/cron/expire được gọi định kỳ bằng cron-job.org (xem docs/TRIEN-KHAI.md). Chưa có test cho check-in đồng thời và các route có session.

## Bản v10
Đăng ký Organizer có hồ sơ: /become-organizer (Customer gửi, có thể gửi lại khi bị từ chối hoặc cần bổ sung), /admin/organizers (duyệt, yêu cầu bổ sung, từ chối có lý do; duyệt thì nâng role lên ORGANIZER, có AuditLog và thông báo). Chưa có upload giấy tờ xác minh. Email SMTP (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM): gửi khi thanh toán thành công; chưa cấu hình hoặc lỗi thì không gửi và không tuyên bố đã gửi. Logic check-in tách ra src/lib/checkin.ts, có test đồng thời (tests/checkin.test.ts, cần TEST_DATABASE_URL). Chưa có: trang Nghệ sĩ, sơ đồ ghế, kiểm tra responsive thật.

## Bản v11
Trang Nghệ sĩ: Admin nhập nghệ sĩ thật ở /admin/artists và gắn vào sự kiện; /artists công khai (không có dữ liệu giả, chưa có thì hiện trạng thái trống); trang sự kiện hiện danh sách nghệ sĩ. Đã kiểm tra bằng Chromium thật các trang tĩnh (/faq, /contact, /login) ở 390, 768, 1440px: không tràn ngang; font Be Vietnam Pro không tải được trong môi trường kiểm tra nên chưa thấy font thật. Chưa kiểm tra bằng trình duyệt các trang cần database. Chưa có: sơ đồ ghế, upload giấy tờ Organizer, test route có đăng nhập.

## Bản v12
Hồ sơ Organizer có upload giấy tờ xác minh (JPG, PNG, WebP, PDF tối đa 5MB, Cloudinary, ký ở server); Admin xem link giấy tờ khi duyệt. Link Cloudinary là link công khai khó đoán, chưa có kiểm soát truy cập riêng. Chưa có: sơ đồ ghế, test route có đăng nhập, kiểm tra trình duyệt các trang cần database.

Xem docs/HUONG-DAN-CHAY.md để chạy lần đầu. Các lệnh npm run db:push, db:seed đọc .env.local (Prisma CLI mặc định không đọc file này).

## Bản v14: kiểm thử thật
Prisma chuyển sang engineType = "client" + adapter pg (src/lib/prisma.ts), không cần tải engine. scripts/dev-ddl.mjs chỉ dùng dựng database TEST khi không chạy được prisma db push. Đã chạy trong sandbox với PostgreSQL 16: tsc sạch lỗi; 13 test (vitest) qua, gồm 20 người đặt đồng thời chỉ 5 vé, webhook lặp, hết hạn booking, check-in đồng thời; 39 kiểm tra đầu-cuối bằng Chromium qua (tests/e2e/smoke.py): phân quyền 401/403, hàng chờ, mua vé, thanh toán demo thành công và thất bại, vé có QR, tải PDF, Staff check-in, Organizer tạo sự kiện và Admin duyệt, trang chủ cập nhật, mobile 390px không tràn ngang. Chưa kiểm tra: đăng nhập Google thật, webhook ngân hàng thật, Cloudinary, SMTP, Groq, font Be Vietnam Pro (sandbox chặn Google Fonts).

## Bản v15
Đăng ký, đăng nhập email và mật khẩu (scrypt), quên và đặt lại mật khẩu (token dùng một lần, hiệu lực 30 phút; chưa cấu hình email thì chỉ ở môi trường dev trang hiện liên kết đặt lại), giới hạn tần suất lưu PostgreSQL (đăng nhập 5 lần sai mỗi 10 phút theo email, đăng ký, quên và đặt lại mật khẩu theo IP). Trang /events có lọc theo từ khóa, thành phố, nghệ sĩ, khoảng ngày, khoảng giá, sắp xếp, phân trang (EVENTS_PAGE_SIZE, mặc định 9). Trang tài khoản: đơn hàng, yêu thích, hồ sơ (đổi tên, đổi hoặc tạo mật khẩu). Test đầu-cuối tests/e2e/auth.py (31 kiểm tra, cần database mới vì đăng ký một email cố định). Kết quả chạy trong sandbox: tsc sạch, vitest 13 qua, smoke 39 qua, auth 31 qua, /events và trang tài khoản không tràn ngang ở 390px. Chưa có: thể loại nhạc để lọc (Event chưa có trường thể loại), các trang Admin còn thiếu, Organizer đơn hàng và người tham dự, lịch sử check-in Staff, khung cổng thanh toán, hoàn tiền, sơ đồ ghế, nhắc sự kiện, trang Về SHOTTIES.

## Bản v16
Admin: đơn hàng, thanh toán (lọc trạng thái, xác nhận thủ công giao dịch cần kiểm tra có lý do và nhật ký, đánh dấu hoàn tiền), vé, lịch sử check-in, nhân viên (thu hồi phân công), cài đặt (thời gian giữ vé 1-60 phút, phí dịch vụ 0-20% áp dụng cho đơn mới). Hoàn tiền CHỈ đánh dấu trong hệ thống (vé REFUNDED, trả tồn kho); tiền thật Admin tự chuyển lại cho khách. Organizer: đơn hàng và người tham dự (chỉ sự kiện của mình), xuất CSV. Staff: sự kiện được phân công kèm số đã check-in, lịch sử quét. Cron nhắc sự kiện trong 24 giờ (POST /api/cron/remind, header x-cron-secret, gọi định kỳ bằng cron-job.org). Trang Về SHOTTIES. Chatbot có thêm getMyOrders, getMyTickets khi đã đăng nhập (chỉ đọc; đường dẫn LLM chưa kiểm tra vì chưa có khóa Groq). Sửa lỗi responsive: bảng làm tràn trang trên điện thoại (thêm min-w-0, grid-cols-1 cho layout). Kiểm thử trong sandbox: tsc sạch; vitest 20 qua (thêm 7 test: xác nhận thủ công, hoàn tiền, cài đặt, nhắc sự kiện); e2e smoke 39, auth 31, admin 44 qua + 5 lỗi responsive đã sửa; 29 trang kiểm tra không tràn ngang ở 390px và 768px. Chưa có: khung VNPay/MoMo/ZaloPay/OnePAY, chuyển đổi webhook SePay/payOS, sơ đồ ghế, stage riêng, quản lý Staff do Organizer, báo cáo theo sự kiện, lọc thể loại nhạc.

## Bản v17
Webhook SePay /api/payments/sepay (đối chiếu tài liệu: Authorization Apikey, transferType in/out, id chống trùng, phản hồi {"success": true}); Organizer phân công Staff vào sự kiện của mình khi Admin bật trong Cài đặt (mặc định tắt); thể loại nhạc (8 thể loại theo đặc tả) khi tạo sự kiện và bộ lọc /events. Kiểm thử trong sandbox: tsc sạch; vitest 27 qua; e2e smoke 39, admin 49, ops2 19 qua. Chưa có: khung VNPay/MoMo/ZaloPay/OnePAY (cần tài khoản và tài liệu từng cổng), payOS (luồng tạo link thanh toán khác luồng VietQR hiện tại), sơ đồ ghế, stage riêng, báo cáo chi tiết từng sự kiện.

## Bản v18
Báo cáo chi tiết từng sự kiện cho Organizer: /organizer/reports/[id] (doanh thu, vé bán trên tổng, tỷ lệ bán, tỷ lệ check-in, doanh thu 14 ngày, doanh thu và bán theo từng loại vé và khu vực, xuất CSV); API /api/organizer/events/[id]/stats chỉ trả sự kiện của chính Organizer (người khác nhận 404). Chạy e2e: dùng thứ tự smoke -> admin -> ops2 -> ops3 trên database sạch (xem tests/e2e). Biểu đồ giới hạn bề rộng cột. Kiểm thử trong sandbox: smoke 39 qua, ops3 11 qua.

## Bản v19
Cổng VNPay (vnp_Version 2.1.0): tạo URL có chữ ký HMAC-SHA512, IPN (RspCode 00/01/02/04/97), trang quay về có kiểm tra chữ ký, xác nhận idempotent. Sửa lỗi: biến môi trường để trống (ví dụ VNPAY_URL=, QUEUE_BATCH=) làm sai giá trị mặc định do dùng ?? thay vì ||; đồng hồ giữ vé hiện 0:00 lúc đầu. Kiểm thử trong sandbox: vitest 38 qua; e2e smoke 39, vnpay 20 qua (chữ ký VNPay trong e2e tính độc lập bằng Python). Chưa thử với VNPay sandbox thật.

## Bản v20: sẵn sàng triển khai
Font Be Vietnam Pro nạp cục bộ (build không phụ thuộc Google Fonts); pool kết nối nhỏ cho serverless (DB_POOL_MAX, mặc định 5); package.json: các gói cần lúc build chuyển sang dependencies, postinstall chạy prisma generate, engines node >=20; API /api/health; docs/TRIEN-KHAI.md và render.yaml. Kiểm thử ở chế độ production (next build + next start) trong sandbox: smoke 39, admin 49, ops2 19, ops3 11, vnpay 20 qua (mỗi bộ chạy trên database sạch theo thứ tự: smoke->admin->ops2; smoke->ops3; smoke->vnpay). Chưa kiểm tra trên Vercel/Render thật.

## Bản v21: đợt 1
Sự kiện: nội dung (giới thiệu, lịch trình, quy định, chính sách hoàn vé, banner), giờ mở bán và kết thúc bán, bật hàng chờ ảo ngay trong trình hướng dẫn (6 bước, dùng chung cho tạo và sửa), lưu nháp, sửa sự kiện (Organizer: nháp, bị từ chối, đã duyệt, đang bán; chờ duyệt thì khóa), gửi duyệt lại sau khi bị từ chối. Đã có đơn hàng thì khóa khu vực và loại vé, vẫn sửa được nội dung, giờ bán, hàng chờ. Lưu lại cùng cấu trúc thì giữ nguyên mã loại vé. Admin: tạo sự kiện (không cần duyệt), sửa, ẩn, hoàn thành, hủy (bắt buộc lý do; đơn đang giữ chỗ hết hạn, vé hợp lệ thành CANCELLED, người mua được thông báo; hoàn tiền xử lý ở trang Thanh toán, không xác nhận thủ công cho sự kiện đã hủy). Trang 404 tiếng Việt; trang không tìm thấy trả mã 200 vì có màn hình tải streaming. Kiểm thử: tsc sạch; vitest 41; e2e production: smoke 39, admin 49, ops2 19, ops3 11, ops4 41, vnpay 20; e2e dev: auth 31. Thứ tự chạy trên database sạch: smoke->admin->ops2; smoke->ops3->ops4; smoke->vnpay; smoke->auth (dev).

## Bản v22: đợt 2
Trang Điều khoản, Bảo mật, Hoàn vé (bản mẫu cần rà soát pháp lý, có dòng cảnh báo); ô đồng ý điều khoản khi mua vé (nút Mua vé khóa tới khi tích; backend bắt buộc acceptTerms và lưu termsAcceptedAt vào đơn); giới hạn tần suất chatbot (30/10 phút theo IP) và tải tệp (20/giờ); quét QR dự phòng bằng jsQR khi không có BarcodeDetector (iPhone); chống CSRF lớp bổ sung theo Origin (src/middleware.ts); tiêu đề bảo mật (nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy). Kiểm thử: tsc sạch; vitest 45 (thêm 4 test giải mã QR bằng jsQR); e2e production: smoke 39, admin 49, ops2 19, ops3 11, ops4 41, vnpay 20, ops5 19 (gồm quét camera giả không có BarcodeDetector); e2e dev: auth 31. Chưa thử trên iPhone thật.

## Bản v23: đợt 3
Trang chủ: thêm Nghệ sĩ nổi bật (nghệ sĩ có nhiều sự kiện đang bán sắp diễn ra nhất, tối đa 6; không có ai thì ẩn), Khám phá theo thể loại, Vì sao chọn SHOTTIES, Đăng ký nhận tin (bắt buộc đồng ý, giới hạn 5 lần/giờ theo IP). Hủy đăng ký ở /unsubscribe (chỉ hủy khi bấm nút). Admin xem danh sách và xuất CSV ở /admin/newsletter. CHƯA có chức năng gửi bản tin và CHƯA xác nhận email hai bước. Thư báo đăng ký (kèm liên kết hủy) chỉ gửi khi có cả SMTP và APP_URL.
Vé: ba tab (Sắp diễn ra; Đã dùng / đã qua; Đã hủy / hoàn), màn hình /tickets/[mã] với QR lớn, chuyển giữa các vé cùng sự kiện, tự cập nhật sau khi được quét, giữ màn hình sáng nếu trình duyệt hỗ trợ. Mất mạng khi màn hình vé đang mở thì QR vẫn còn (mở mới khi mất mạng thì không được). API chỉ trả QR cho vé còn hiệu lực.
PWA cho Staff: manifest, icon, service worker phạm vi /staff chỉ lưu trang báo mất mạng; KHÔNG check-in ngoại tuyến. Đăng nhập xong quay lại đúng trang (?next=, chỉ nhận đường dẫn nội bộ).
Sửa lỗi máy quét của v22: mã QR còn nằm trước camera bị gửi lại, màn hình xanh "Vé hợp lệ" đổi thành đỏ "Vé đã được sử dụng"; mất mạng khi quét làm vòng quét dừng mà không báo gì (nhận ra khi đọc mã).
NÂNG CẤP TỪ v22: có bảng mới NewsletterSubscriber. Chạy `npm install`, `npm run db:generate`, `npm run db:push` trước khi chạy hoặc triển khai bản này.
Kiểm thử trong sandbox: tsc sạch; vitest 58; e2e production: smoke 39, admin 49, ops2 19, ops3 11, ops4 41, vnpay 20, ops5 19, ops6 57 (chạy sau smoke trên database sạch); e2e dev: auth 31; thử riêng trang báo mất mạng bằng cách tắt server (2 kiểm tra, chưa đưa vào bộ test). Chưa thử cài PWA và quét trên iPhone hoặc Android thật.

## Bản v24
- Trang thanh toán chỉ hiện ảnh QR, mã đơn (SHT..., cũng là nội dung chuyển khoản) và số tiền, kèm đồng hồ giữ vé. Ảnh QR dùng mẫu qr_only, không gửi tên chủ tài khoản; API đơn không trả số tài khoản dạng chữ. App ngân hàng của người chuyển VẪN có thể hiện tên chủ tài khoản nhận: website không can thiệp được. Chưa quét thử bằng app ngân hàng thật.
- Chatbot giữ vé qua tool calling: công cụ proposeHold chỉ đọc và soạn đề xuất; khách tự đồng ý điều khoản rồi bấm xác nhận, gọi đúng POST /api/bookings. Chỉ có khi đã đăng nhập và đã cấu hình GROQ_API_KEY, GROQ_MODEL (model phải hỗ trợ tool calling). Đã thử với máy chủ LLM giả, CHƯA thử với Groq thật.
- Sửa lỗi chống đầu cơ: nhiều yêu cầu đặt vé đồng thời của cùng một tài khoản vượt được giới hạn (tái hiện: giới hạn 2 vé, lấy được 5; giới hạn 3 đơn chờ, tạo được 5). Giờ dùng advisory lock theo tài khoản; kiểm tra hàng chờ chuyển ra ngoài giao dịch. Giới hạn vẫn tính theo tài khoản, không chặn được một người dùng nhiều tài khoản.
- Nâng cấp từ v23: không đổi cấu trúc database. (Từ v22 vẫn cần các bước ở mục v23.)
- Kiểm thử trong sandbox: tsc sạch; vitest 60; e2e production: smoke 39, admin 49, ops2 19, ops3 11, ops4 41, vnpay 20, ops5 19, ops6 57, ops7 20; e2e dev: auth 31. Sửa bài test ops6: đợi trang tải dần hiện xong rồi mới kiểm tra.

## Bản v25: sơ đồ ghế, MoMo, ZaloPay, OnePAY, đăng nhập Facebook
**Nâng cấp từ v24: bắt buộc chạy `npm run db:push`** (bảng `Seat`; cột mới ở `TicketType`, `Ticket`, `User`). Nếu Prisma hỏi xác nhận về ràng buộc unique của `User.facebookId`: cột này mới, đang rỗng. `npm run db:seed` thêm loại vé "Khán đài" có sơ đồ vào sự kiện EDM Skyline (dữ liệu mẫu, không bắt buộc).

- **Sơ đồ ghế:** mỗi loại vé có thể bật "Khách chọn ghế theo sơ đồ" (tối đa 26 hàng × 40 ghế). Loại không bật vẫn bán theo khu vực. Máy chủ khóa ghế trong cùng giao dịch giữ vé. Số ghế hiện trên vé, PDF, check-in, danh sách người tham dự và CSV. Chatbot không giữ vé loại này, chỉ dẫn khách sang trang sự kiện. Sơ đồ là lưới chữ nhật, chưa vẽ được lối đi hay ghế khuyết.
- **MoMo, ZaloPay, OnePAY:** nút chỉ hiện khi đã cấu hình khóa. Địa chỉ để trống là môi trường thử.
- **Facebook:** đăng nhập và liên kết ở mục Hồ sơ. Không tự gộp tài khoản theo email. Tài khoản do Facebook tạo sẽ bị gỡ liên kết Facebook khi có người đăng nhập Google hoặc đặt lại mật khẩu bằng đúng email đó (người đó chứng minh được mình sở hữu email); họ liên kết lại trong Hồ sơ.

**Sửa lỗi có từ v24 trở về trước** (có kiểm thử tái hiện):
- Hai thông báo thanh toán đến cùng lúc cho một đơn có thể phát vé hai lần (đơn 2 vé thành 4 vé, số vé đang giữ âm).
- Hủy sự kiện đúng lúc tiền đang về hoặc đơn đang hết hạn có thể làm sai số vé đang giữ.
- Mã giao dịch trả sai tiền bị ghi đè khi khách trả lại; ghi chú đối soát bị ghi đè khi xác nhận hoặc hoàn tiền. Admin chưa đánh dấu hoàn được khoản "cần kiểm tra" (nay có nút "Đã hoàn tiền").

**Mức độ kiểm thử:** ba cổng mới và Facebook CHỈ được thử với máy chủ giả. Chưa gọi sandbox thật nào. Xem `docs/TRIEN-KHAI.md`.

**Còn hạn chế:** đăng ký bằng mật khẩu chưa xác minh email, nên người khác có thể đăng ký trước bằng email của bạn; nếu sau đó chủ email đăng nhập Google, hai người dùng chung tài khoản. Cần thêm bước xác minh email trước khi chạy thật. Phiên đăng nhập đã cấp không bị thu hồi khi gỡ liên kết.

### Đổi tài khoản nhận tiền trên trang Admin
Admin → **Cài đặt** → **Tài khoản nhận tiền** → Đổi tài khoản → Tạo mã QR thử → quét để đọc tên người nhận → tích xác nhận → nhập mật khẩu → Lưu.

- Áp dụng ngay, kể cả cho đơn đang chờ; không cần triển khai lại. Bản lưu trên web **được ưu tiên hơn** `BANK_BIN`, `BANK_ACCOUNT_NO`: sau khi đã lưu, sửa hai biến này không còn tác dụng.
- Chỉ Admin đổi được, phải nhập lại mật khẩu (tối đa 5 lần mỗi giờ). Mỗi lần đổi ghi vào Nhật ký hoạt động và báo cho mọi Admin (trong web, và qua email nếu đã cấu hình SMTP).
- **Admin chỉ đăng nhập bằng Google nên tạo mật khẩu ngay**: tài khoản chưa có mật khẩu thì ai đang giữ phiên đăng nhập có thể tự đặt mật khẩu mới.
- Muốn khóa hẳn: đặt `BANK_EDIT=off` trên máy chủ.
- Nếu dùng SePay, liên kết tài khoản mới với SePay thì chuyển khoản mới tự được xác nhận.
- Tính năng này không đổi cấu trúc database. Cách làm trên chỉ đổi tài khoản của QR chuyển khoản; VNPay, MoMo, ZaloPay, OnePAY nhận tiền theo hợp đồng merchant của từng cổng.

## Bản v27

**Nâng cấp: bắt buộc chạy `npm run db:push` TRƯỚC khi triển khai** (thêm bảng `PendingRegistration`; không đổi bảng cũ).

- Đơn đã hết hạn, đã hủy hoặc đã hoàn tiền không còn hiện mã QR và nút thanh toán; API cũng không trả mã QR. Trang đơn đã đóng có link quay lại sự kiện.
- Khách tự **Hủy giữ vé** được ở trang thanh toán. Đơn đã nhận một giao dịch đang chờ kiểm tra thì không hủy được.
- Trang báo lỗi chung; sửa trang báo cáo Admin tràn ngang ở 360px; ẩn nút Chat ở khu Admin và Nhà tổ chức.
- Giới hạn tần suất đếm bằng một câu lệnh, nên gửi đồng thời không vượt được.

### Xác minh email khi đăng ký
Tài khoản chỉ được tạo sau khi mở liên kết trong thư (hiệu lực 24 giờ) **và** nhập lại mật khẩu đã đặt.

- Bật tự động khi có đủ `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`. Trên web thật phải có thêm `APP_URL`, thiếu thì không ai đăng ký được.
- `EMAIL_VERIFY=on` luôn bắt buộc; `EMAIL_VERIFY=off` tắt; để trống thì tự động như trên.
- Chưa cấu hình SMTP thì đăng ký như cũ, **không xác minh**. Xem trạng thái ở Admin → Cài đặt.
- Tài khoản đã có từ trước không bị ảnh hưởng, và cũng không được xác minh lại. Tài khoản đăng ký khi chưa bật vẫn có thể do người không sở hữu email tạo.
- Mỗi địa chỉ mạng yêu cầu tối đa 3 thư mỗi giờ cho một email (tổng tối đa 10). Địa chỉ mạng đọc từ `X-Forwarded-For`: chỉ tin được khi máy chủ phía trước ghi đè header này.

## Bản v28
Logo chính thức (nền trong suốt) ở đầu trang, chân trang, vé PDF, icon tab trình duyệt và icon app Check-in. File web: `public/brand/logo.png`; file dùng cho PDF: `assets/brand/logo.png`. Không đổi database so với v27.

## Bản v35: sơ đồ khu vực tự chỉnh
- Organizer (sự kiện của mình) và Admin: nút **Sơ đồ khu vực** ở danh sách sự kiện, hoặc bước 4 khi tạo, sửa sự kiện.
- 4 mẫu bố cục: Chữ T cơ bản, Sân vận động, Sân khấu chữ X, Nhiều khối. Kéo khối để di chuyển, kéo chấm tròn để đổi hình, xoay, đổi cỡ, nhân đôi, tạo khối đối xứng; mỗi khu có thể có nhiều khối.
- Thêm, đổi tên, đổi màu, đổi sức chứa, xóa khu ngay cả khi đang bán. Giá và loại vé đã có không đổi; khu đã từng có đơn hàng thì không xóa được.
- **Database có thêm cột `Event.seatMap`. Phải chạy `npm run db:push` trước khi đẩy mã lên GitHub** (`cap-nhat.bat` đã làm đúng thứ tự này).
- Sửa kèm: tab trên thanh đầu trang đè lên nút tài khoản khi đã đăng nhập; trang sửa mở từ trước không còn ghi đè thay đổi mới hơn.

## Bản v36
- Bấm tên ở góc phải để mở Hồ sơ. Đổi hoặc gỡ ảnh đại diện (cắt vuông 256px trên trình duyệt, lưu trong bảng mới `UserAvatar`, **cần `npm run db:push`**).
- Chat khi chưa kết nối AI: lọc theo tên sự kiện, nghệ sĩ, thành phố; câu hỏi chung thì liệt kê sự kiện sắp diễn ra.
- Khi gửi lại lịch sử cho Groq chỉ giữ các trường chuẩn (một số model trả thêm `reasoning`).
- Khung thông báo đóng khi bấm ra ngoài hoặc nhấn Esc; chữ cái đại diện bỏ qua mã số ở đầu tên.

## Bản v37
- Đăng nhập (email, Google, Facebook) xong vào thẳng trang theo vai trò: Admin `/admin`, Organizer `/organizer`, Staff `/staff`, khách `/`. Nếu đang cần quay lại một trang (`?next=`) thì về đúng trang đó.
- Không đổi cấu trúc database so với v36.

## Bản v38
- Thanh đầu trang gọn thành một hàng cho mọi vai trò: logo trái, tab ở giữa, chuông và menu tài khoản bên phải.
- Hồ sơ, đơn hàng, Trở thành Organizer và Đăng xuất nằm trong menu tài khoản (bấm vào tên).
- Không đổi cấu trúc database.

## Bản v39
- Trang làm việc của Admin, Organizer, Staff không còn thanh tab phía trên: Trang chủ, menu quản lý, thông báo, hồ sơ và Đăng xuất đều ở cột trái (trên điện thoại mở bằng nút ☰).
- Khi ba vai trò này sang xem trang khách (Trang chủ, Sự kiện...), thanh trên có một tab để quay về trang làm việc.
- Khách hàng giữ nguyên thanh trên. Không đổi cấu trúc database.

## Bản v40
- "Quản trị" đổi thành "Quản trị viên"; nhãn vai trò dùng tiếng Việt (Nhà tổ chức, Nhân viên).
- Khu Check-in có trang **Thống kê vé** (`/staff/reports`): tổng vé, đã check-in, chưa vào, vé hủy hoặc hoàn, lượt quét bị từ chối, khách vào theo giờ, theo khu vực, lượt quét của tôi, lọc theo sự kiện, tải CSV. Nhân viên chỉ thấy sự kiện được phân công; không có doanh thu hay thông tin người mua.
- Không đổi cấu trúc database.

## Bản v41 (chatbot)
- Trợ lý "Shotties": giọng vui vẻ, tự nhiên; không có show khách hỏi thì gợi ý show khác đang mở bán.
- searchEvents tìm theo tên, nghệ sĩ, thể loại, địa điểm (không phân biệt dấu), thành phố, giá tối đa, tháng. Thêm công cụ getEventDetails (lịch diễn, quy định, hoàn vé, địa chỉ).
- Khung chat mới: câu hỏi gợi ý, thẻ sự kiện bấm được, hiệu ứng đang gõ, tự cuộn, báo riêng khi Groq quá giới hạn.
- Giữ nguyên giới hạn an toàn: công cụ chỉ đọc, khách tự xác nhận giữ vé. Không đổi cấu trúc database.
- cap-nhat.bat không còn dừng ở danh sách file dài.

## Bản v42 (thanh toán thật)
- Bán thật: bỏ PAYMENT_MODE=demo, đặt PAYMENT_WEBHOOK_SECRET và tạo webhook SePay tới /api/payments/sepay (xác thực API Key, sự kiện Tiền vào).
- Trang thanh toán hiện "Đang chờ ngân hàng báo tiền về" và chỉ phát vé khi nhận đúng số tiền, đúng mã đơn, trong thời gian giữ vé; trường hợp khác vào mục cần kiểm tra của Admin.
- Chỉ hiện QR ngân hàng khi máy chủ có PAYMENT_WEBHOOK_SECRET (biến này có mặt chưa đảm bảo webhook SePay đã cấu hình đúng: phải thử chuyển khoản thật số tiền nhỏ).

## Bản v43 (thanh toán bằng QR, mô phỏng)
- Khi PAYMENT_MODE=demo: trang thanh toán hiện QR kèm số tiền. Quét bằng camera điện thoại mở /pay-qr/..., bấm "Xác nhận thanh toán" thì máy tính tự chuyển sang Nhận vé.
- ĐÂY LÀ MÔ PHỎNG: không có tiền được chuyển, ai quét mã đơn của mình và xác nhận đều nhận được vé. Không dùng để bán vé thật. Khi báo cáo phải nói đúng như vậy.
- Giao diện không còn ô cảnh báo demo, chỉ còn dòng "Không cần chuyển khoản, tài khoản của bạn không bị trừ tiền". Mã giao dịch của luồng này bắt đầu bằng QR-.
- Mã trong QR được ký riêng cho từng đơn và hết hiệu lực cùng thời gian giữ vé. Không cần thêm biến môi trường, không đổi cấu trúc database.

## Bản v44
- Trang thanh toán trên máy tính bỏ hai dòng hướng dẫn dưới số tiền. Ô chờ đổi thành "Đang chờ thanh toán". Trang xác nhận trên điện thoại giữ nguyên.

## Bản v45 (sơ đồ khu vực: font, cỡ chữ, màu từng khối)
- Trong trình sửa sơ đồ, bấm một khối để chọn Font chữ (5 kiểu), Cỡ chữ (Tự động hoặc 12-56) và Màu khối.
- "Tô giống vậy cho cả khu này" và "Dùng font và cỡ chữ này cho mọi khối" để áp nhanh. Đổi khu của khối hoặc chọn mẫu bố cục mới sẽ bỏ màu riêng.
- Màu riêng chỉ đổi trên sơ đồ; chú thích dưới sơ đồ đổi theo khi mọi khối của khu cùng một màu. Các chỗ khác vẫn dùng màu của khu.
- Cỡ chữ cố định lớn có thể tràn khỏi khối hẹp; khối hẹp nên để Tự động.
- Font thêm: Anton, Playfair Display, Pacifico (giấy phép OFL, public/fonts). Không đổi cấu trúc database, sơ đồ cũ giữ nguyên.

## Bản v46 (Quản lý người dùng)
- Danh sách người dùng hiện ảnh đại diện (trước đây API không trả ảnh nên chỉ hiện chữ cái).
- Thêm nút "Xem": thông tin tài khoản, cách đăng nhập, đơn vé (5 đơn mới nhất), hồ sơ nhà tổ chức, sự kiện đã tạo, sự kiện được phân công. Chỉ đọc, chỉ Admin, không trả mật khẩu băm hay mã định danh.
- Không đổi cấu trúc database.

## v47: bấm được toàn web, giao diện sáng/tối, bỏ màu cam
- Nghệ sĩ: admin bấm thẻ để sửa, đổi ảnh, gỡ khỏi sự kiện, xóa. Khán giả bấm thẻ để mở trang /artists/[slug].
- Địa điểm: admin sửa/xóa (không xóa địa điểm đang dùng, không hạ sức chứa dưới số chỗ đã chia); nhà tổ chức sửa địa điểm của mình khi chưa duyệt.
- Thông báo, thẻ số liệu, thẻ sự kiện/đơn hàng và dòng trong bảng đều bấm được.
- Trang Liên hệ: số mặc định 0708045681 (SUPPORT_PHONE ghi đè). Email chỉ hiện khi đặt SUPPORT_EMAIL.
- Nút đổi giao diện sáng/tối ở đầu trang và thanh bên (mặc định tối, nhớ theo trình duyệt). Bảng màu ở src/app/themes.css.
- Thay màu cam bằng hồng neon, tím điện, xanh điện, vàng chanh. Màu khu vực đã lưu trong CSDL không tự đổi: chỉnh ở trang Sơ đồ khu vực.
- Không đổi cấu trúc CSDL, không cần db push.
- Bài bấm thử trên trình duyệt: quét trang và thử từng chức năng cho 4 vai trò; thêm tests/clickable.test.ts.
