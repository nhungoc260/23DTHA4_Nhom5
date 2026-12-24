"use client";
import { DataTable, dt } from "@/components/DataTable";
export default function P() { return <main><h1 className="mb-3 text-4xl">Lịch sử check-in</h1><DataTable url="/api/admin/checkins" search="Tìm mã vé hoặc email Staff" cols={[{ key: "at", label: "Thời gian", fmt: dt }, { key: "code", label: "Mã vé" }, { key: "event", label: "Sự kiện" }, { key: "result", label: "Kết quả" }, { key: "staff", label: "Nhân viên" }]} /></main>; }
