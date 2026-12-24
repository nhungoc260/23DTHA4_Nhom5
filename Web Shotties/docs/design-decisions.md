# Quyết định thiết kế (bản redesign 2027)
Giao diện làm lại theo hướng Premium Music Festival x Electric Purple. Chỉ đổi lớp giao diện: không đụng Prisma schema, API, xác thực, phân quyền, đặt vé hay thanh toán.

## Màu (lấy từ logo thật `public/brand/logo.png`)
- Tím thương hiệu: `#9A3FEA` (nút, trạng thái chọn), `#C45BFF` neon (viền, glow), `#CDB0FF` lavender (liên kết), `#E5B5FF` (số ngày, điểm sáng). Nền đen tím `#0D0716`, tím than `#160D26`, `#1E1332`.
- Màu nhấn có chủ đích: hồng `#FF69B4` + san hô `#FF8066` (CTA mua vé), vàng `#F5C76A` (giá, cảnh báo), ngọc `#48D6C6` (thành công, organizer), cyan `#65C9FF` (dữ liệu). Lỗi dùng `#FF7A90`.
- Phân vùng: khách hàng nền tối có hình ảnh và ánh sáng sân khấu; Organizer nhấn ngọc; Admin nhấn vàng. Tím vẫn là nhận diện chung.
- Thẻ số liệu: tím tổng quan, hồng người dùng, cam đơn hàng, ngọc thanh toán thành công, vàng cảnh báo. Biểu đồ dùng bảng màu 6 màu (`PALETTE` trong `Charts.tsx`).

## Chữ
Barlow Condensed (tiêu đề kiểu poster) + Be Vietnam Pro (nội dung), đều có sẵn trong dự án, hỗ trợ tiếng Việt. Không thêm font hay thư viện mới.

## Thành phần dùng chung
- `globals.css`: token màu, nút (`button`, `.btn`, `.btn-cta`, `.btn-ghost`, `.btn-danger`, `.btn-ok`, `.btn-sm`), input, card và biến thể (`.card-glow/-warm/-cool/-flat`), `.badge`, `.stage` (khung ánh sáng sân khấu), bảng trong card, tôn trọng `prefers-reduced-motion`.
- `components/ui.tsx`: `Badge`, `StatusBadge`, `PageHeader`, `EmptyState`, `Steps` (thanh các bước đặt vé).
- `components/Charts.tsx`: `Stat`, `BarChart`, `AreaChart`, `Donut`.
- `components/EventCard.tsx`: `EventCard` (cuống vé) và `EventTile` (áp phích lớn cho khu nổi bật).
- `components/Sidebar.tsx` (nhóm mục, tông màu theo khu vực), `Footer.tsx`, `AuthShell.tsx`.

## Dữ liệu
Không dựng dữ liệu giả. Khu nổi bật, thành phố, nghệ sĩ, thể loại và số liệu dashboard đều lấy từ database và API sẵn có; không có dữ liệu thì mục tự ẩn hoặc hiện trạng thái trống.
