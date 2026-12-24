"use client";
import { useEffect, useState } from "react";
import { DataTable, dt, money } from "@/components/DataTable";
export default function P() {
  const [st, setSt] = useState(""); const [n, setN] = useState(0); const [err, setErr] = useState("");
  useEffect(() => { const s = new URLSearchParams(window.location.search).get("status"); if (s) setSt(s); }, []);
  async function act(id: string, action: "confirm" | "refund") {
    const reason = prompt(action === "confirm" ? "Lý do xác nhận thủ công (đã đối chiếu sao kê)?" : "Lý do hoàn tiền? (Hệ thống chỉ đánh dấu, bạn tự chuyển tiền lại cho khách)"); if (!reason) return;
    setErr(""); const r = await fetch("/api/admin/payments/" + id, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, reason }) }); if (r.ok) setN(n + 1); else setErr((await r.json()).error);
  }
  return <main><h1 className="mb-3 text-4xl">Thanh toán</h1>
    <select aria-label="Lọc trạng thái" value={st} onChange={(e) => setSt(e.target.value)} className="mb-3"><option value="">Tất cả</option>{["PENDING", "SUCCESS", "FAILED", "NEEDS_REVIEW", "EXPIRED", "REFUNDED"].map((s) => <option key={s}>{s}</option>)}</select>
    {err && <p role="alert" className="text-pink">{err}</p>}
    <DataTable reload={n} url={"/api/admin/payments" + (st ? "?status=" + st : "")} search="Tìm mã đơn hoặc mã giao dịch" cols={[{ key: "updatedAt", label: "Thời gian", fmt: dt }, { key: "code", label: "Mã đơn" }, { key: "amountVnd", label: "Số tiền", fmt: money }, { key: "status", label: "Trạng thái" }, { key: "providerTxId", label: "Mã giao dịch" }, { key: "note", label: "Ghi chú" },
      { key: "id", label: "", fmt: (id, r) => r.status === "NEEDS_REVIEW" ? <span className="flex gap-2"><button onClick={() => act(id, "confirm")}>Xác nhận</button><button onClick={() => act(id, "refund")} className="bg-pink">Đã hoàn tiền</button></span> : r.status === "SUCCESS" ? <button onClick={() => act(id, "refund")} className="bg-pink">Hoàn tiền</button> : null }]} /></main>;
}
