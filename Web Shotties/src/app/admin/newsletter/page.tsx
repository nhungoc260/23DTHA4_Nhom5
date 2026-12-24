"use client";
import { DataTable, dt } from "@/components/DataTable";
export default function P() {
  return <main><h1 className="mb-1 text-4xl">Đăng ký nhận tin</h1>
    <p className="mb-3 text-sm opacity-80">Hệ thống chỉ lưu danh sách, chưa gửi bản tin. Email chưa được xác nhận qua thư. Khi gửi bằng công cụ ngoài, hãy kèm liên kết hủy đăng ký trong tệp CSV và chỉ dùng tệp mới xuất.</p>
    <a href="/api/admin/newsletter?format=csv" className="mb-3 inline-block text-azure underline">Xuất CSV người còn đăng ký</a>
    <DataTable url="/api/admin/newsletter" search="Tìm email" cols={[{ key: "email", label: "Email" }, { key: "consentAt", label: "Đồng ý lúc", fmt: dt }, { key: "unsubscribedAt", label: "Trạng thái", fmt: (v) => (v ? "Đã hủy" : "Đang đăng ký") }]} /></main>;
}
