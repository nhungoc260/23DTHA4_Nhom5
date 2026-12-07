"use client";
import { useEffect, useState } from "react";
import { DataTable, dt, money } from "@/components/DataTable";
export default function P() {
  const [evs, setEvs] = useState<any[]>([]); const [ev, setEv] = useState("");
  useEffect(() => { fetch("/api/organizer/events").then((r) => r.ok ? r.json() : []).then(setEvs); }, []);
  return <main><h1 className="mb-3 text-4xl">Đơn hàng</h1><select aria-label="Sự kiện" value={ev} onChange={(e) => setEv(e.target.value)} className="mb-3"><option value="">Tất cả sự kiện</option>{evs.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select>
    <DataTable url={"/api/organizer/orders" + (ev ? "?eventId=" + ev : "")} search="Tìm mã đơn, tên hoặc email khách" cols={[{ key: "createdAt", label: "Thời gian", fmt: dt }, { key: "code", label: "Mã đơn" }, { key: "customer", label: "Khách" }, { key: "event", label: "Sự kiện" }, { key: "ticketType", label: "Loại vé" }, { key: "quantity", label: "SL" }, { key: "totalVnd", label: "Tổng", fmt: money }, { key: "status", label: "Trạng thái" }]} /></main>;
}
