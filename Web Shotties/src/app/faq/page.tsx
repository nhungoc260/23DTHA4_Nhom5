const faq: [string, string][] = [
  ["Vé được giữ trong bao lâu?", "10 phút kể từ khi bạn bấm Mua vé. Hết hạn, đơn tự hủy và vé được trả lại kho."],
  ["Thanh toán như thế nào?", "Quét mã QR VietQR bằng app ngân hàng. Số tiền và nội dung chuyển khoản đã điền sẵn, hãy giữ nguyên nội dung. Trang sẽ tự cập nhật khi hệ thống nhận được tiền."],
  ["Chuyển sai số tiền hoặc sau khi hết hạn thì sao?", "Đơn được chuyển sang trạng thái cần kiểm tra thủ công. Vui lòng liên hệ hỗ trợ kèm mã đơn."],
  ["Vé của tôi nằm ở đâu?", "Ở mục Vé của tôi. Mỗi vé có một mã QR riêng để quét tại cổng."],
  ["Tôi mua được tối đa bao nhiêu vé?", "Mỗi loại vé có giới hạn trên mỗi tài khoản, hiển thị ở trang sự kiện."],
  ["Có hoàn vé không?", "Chính sách hoàn vé do ban tổ chức quy định cho từng sự kiện. Hiện chưa có chức năng hoàn vé tự động, vui lòng liên hệ hỗ trợ."],
];
export default function FAQ() {
  return <main className="mx-auto max-w-2xl py-10"><h1 className="mb-6 text-4xl"><span className="text-grad">Câu hỏi thường gặp</span></h1>
    {faq.map(([q, a]) => <details key={q} className="card mb-3 p-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 opacity-80">{a}</p></details>)}</main>;
}
