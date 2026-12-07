import { LegalPage } from "@/components/LegalPage";
export const metadata = { title: "Chính sách hoàn vé · SHOTTIES" };
export default function P() {
  return <LegalPage current="/refund-policy" title="Chính sách hoàn vé" intro="Khi nào được hoàn vé, hoàn như thế nào và cần liên hệ ai." sections={[
    { id: "theo-su-kien", title: "Hoàn vé theo từng sự kiện", body: <p>Chính sách hoàn vé do nhà tổ chức quy định và hiển thị ở mục Chính sách hoàn vé trên trang của từng sự kiện. Nếu sự kiện không ghi, vui lòng liên hệ hỗ trợ trước khi mua.</p> },
    { id: "su-kien-huy", title: "Sự kiện bị hủy", body: <p>Khi sự kiện bị hủy, vé không còn hiệu lực và bạn được thông báo trong website. Hãy liên hệ hỗ trợ kèm mã đơn để được xử lý hoàn tiền.</p> },
    { id: "cach-hoan", title: "Cách hoàn tiền", body: <p>Hệ thống đánh dấu đơn đã hoàn tiền và vô hiệu hóa vé. Việc chuyển tiền lại do quản trị viên thực hiện thủ công ngoài hệ thống, nên thời gian nhận tiền phụ thuộc ngân hàng. Vé đã check-in không được hoàn.</p> },
  ]} />;
}
