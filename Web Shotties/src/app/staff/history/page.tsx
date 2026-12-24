"use client";
import { DataTable, dt } from "@/components/DataTable";
import { Badge, PageHeader, type Tone } from "@/components/ui";
const label: Record<string, string> = { OK: "Hợp lệ", ALREADY_USED: "Đã sử dụng", NOT_FOUND: "Không tồn tại", WRONG_EVENT: "Sai sự kiện", CANCELLED: "Đã hủy", REFUNDED: "Đã hoàn tiền", INVALID: "Không hợp lệ" };
const tone: Record<string, Tone> = { OK: "green", ALREADY_USED: "gold", NOT_FOUND: "red", WRONG_EVENT: "red", CANCELLED: "red", REFUNDED: "cyan", INVALID: "red" };
export default function P() {
  return <main><PageHeader title="Lịch sử quét" desc="Mọi lượt quét của bạn, mới nhất ở trên. Xem lại đây khi vé báo đã sử dụng." />
    <DataTable url="/api/staff/history" search="Tìm mã vé" cols={[{ key: "at", label: "Thời gian", fmt: dt }, { key: "code", label: "Mã vé", fmt: (v) => <span className="font-mono">{v}</span> }, { key: "event", label: "Sự kiện" }, { key: "result", label: "Kết quả", fmt: (v) => <Badge tone={tone[v] ?? "muted"}>{label[v] ?? v}</Badge> }]} /></main>;
}
