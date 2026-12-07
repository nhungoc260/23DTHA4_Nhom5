import { LegalPage } from "@/components/LegalPage";
export const metadata = { title: "Điều khoản sử dụng · SHOTTIES" };
export default function P() {
  return <LegalPage current="/terms" title="Điều khoản sử dụng" intro="Những điều bạn cần biết khi đặt vé và dùng tài khoản trên SHOTTIES." sections={[
    { id: "vai-tro", title: "Vai trò của SHOTTIES", body: <p>SHOTTIES là nền tảng kết nối khán giả với nhà tổ chức sự kiện. Nội dung, giá vé, quy định tham dự và chính sách hoàn vé của từng sự kiện do nhà tổ chức cung cấp và hiển thị trên trang sự kiện.</p> },
    { id: "dat-ve", title: "Đặt vé và thanh toán", body: <p>Khi bạn bấm Mua vé, vé được giữ trong thời gian giới hạn hiển thị trên trang thanh toán. Hết thời gian mà chưa thanh toán, đơn tự hủy và vé được trả lại kho. Vé chỉ được phát hành sau khi hệ thống xác nhận đã nhận đủ tiền. Hãy giữ nguyên nội dung chuyển khoản. Chuyển sai số tiền hoặc sau khi đơn hết hạn có thể cần xử lý thủ công và hoàn tiền.</p> },
    { id: "ve-dien-tu", title: "Vé điện tử", body: <p>Mỗi vé có một mã QR riêng và chỉ check-in được một lần. Không chia sẻ mã QR cho người khác; ai quét trước sẽ được vào. Vé đã hủy hoặc đã hoàn tiền không còn hiệu lực.</p> },
    { id: "gioi-han", title: "Giới hạn mua vé", body: <p>Mỗi tài khoản có giới hạn số vé cho mỗi loại vé. Hệ thống có thể dùng hàng chờ và các biện pháp chống đầu cơ, đồng thời có quyền hủy đơn có dấu hiệu gian lận.</p> },
    { id: "tai-khoan", title: "Tài khoản", body: <p>Bạn chịu trách nhiệm về thông tin đăng nhập của mình. Tài khoản vi phạm có thể bị khóa.</p> },
  ]} />;
}
