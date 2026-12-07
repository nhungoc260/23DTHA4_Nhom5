"use client";
import { DataTable, dt } from "@/components/DataTable";
export default function P() { return <main><h1 className="mb-3 text-4xl">Vé</h1><DataTable url="/api/admin/tickets" search="Tìm mã vé hoặc email" cols={[{ key: "code", label: "Mã vé" }, { key: "event", label: "Sự kiện" }, { key: "ticketType", label: "Loại vé" }, { key: "seat", label: "Ghế" }, { key: "email", label: "Khách" }, { key: "status", label: "Trạng thái" }, { key: "checkedInAt", label: "Check-in lúc", fmt: dt }]} /></main>; }
