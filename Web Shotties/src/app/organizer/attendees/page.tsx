"use client";
import { useEffect, useState } from "react";
import { DataTable, dt } from "@/components/DataTable";
export default function P() {
  const [evs, setEvs] = useState<any[]>([]); const [ev, setEv] = useState("");
  useEffect(() => { fetch("/api/organizer/events").then((r) => r.ok ? r.json() : []).then(setEvs); }, []);
  return <main><h1 className="mb-3 text-4xl">Người tham dự</h1><div className="mb-3 flex flex-wrap items-center gap-3"><select aria-label="Sự kiện" value={ev} onChange={(e) => setEv(e.target.value)}><option value="">Tất cả sự kiện</option>{evs.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select>
    {ev && <a className="text-sm text-azure underline" href={`/api/organizer/events/${ev}/attendees`}>Xuất CSV</a>}</div>
    <DataTable url={"/api/organizer/attendees" + (ev ? "?eventId=" + ev : "")} search="Tìm mã vé, tên hoặc email" cols={[{ key: "code", label: "Mã vé" }, { key: "name", label: "Tên" }, { key: "email", label: "Email" }, { key: "ticketType", label: "Loại vé" }, { key: "seat", label: "Ghế" }, { key: "status", label: "Trạng thái" }, { key: "checkedInAt", label: "Check-in lúc", fmt: dt }]} /></main>;
}
