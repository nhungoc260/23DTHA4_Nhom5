import { LegalPage } from "@/components/LegalPage";
export const metadata = { title: "Chính sách bảo mật · SHOTTIES" };
export default function P() {
  return <LegalPage current="/privacy" title="Chính sách bảo mật" intro="SHOTTIES lưu những dữ liệu nào, chia sẻ với ai và bạn có những quyền gì." sections={[
    { id: "du-lieu", title: "Dữ liệu chúng tôi lưu", body: <p>Họ tên và email (từ đăng ký, đăng nhập Google hoặc Facebook), mã định danh Facebook nếu bạn đăng nhập hoặc liên kết Facebook, mật khẩu ở dạng đã băm (nếu bạn dùng mật khẩu), đơn hàng, giao dịch, vé và lịch sử check-in, thông báo, sự kiện yêu thích, hồ sơ nhà tổ chức nếu bạn đăng ký (kèm giấy tờ bạn tải lên), và email cùng thời điểm đồng ý nếu bạn đăng ký nhận tin (bạn có thể yêu cầu hủy hoặc xóa). Chúng tôi không lưu số thẻ thanh toán.</p> },
    { id: "cookie", title: "Cookie", body: <p>Chỉ dùng cookie phiên đăng nhập, không dùng cookie quảng cáo.</p> },
    { id: "ben-thu-ba", title: "Bên thứ ba", body: <p>Tùy cấu hình, dữ liệu có thể đi qua: Google và Facebook (đăng nhập), ngân hàng hoặc cổng thanh toán như VNPay, MoMo, ZaloPay, OnePAY (xác nhận thanh toán), Cloudinary (ảnh và giấy tờ tải lên), nhà cung cấp email (thư xác nhận), nhà cung cấp mô hình ngôn ngữ (nội dung tin nhắn bạn gửi cho chatbot), và dịch vụ lưu trữ web và cơ sở dữ liệu.</p> },
    { id: "quyen", title: "Quyền của bạn", body: <p>Bạn có thể sửa họ tên trong mục Hồ sơ. Hiện chưa có chức năng tự xóa tài khoản; hãy gửi yêu cầu xóa hoặc xuất dữ liệu qua email liên hệ bên dưới. Dữ liệu giao dịch có thể phải giữ lại để đối soát.</p> },
  ]} />;
}
