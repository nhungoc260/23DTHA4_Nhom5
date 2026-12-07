"use client";
import { useState } from "react";
import { DataTable } from "@/components/DataTable";
import { UserDetail } from "@/components/UserDetail";
import { Avatar, Badge, Notice, PageHeader, RoleBadge } from "@/components/ui";
export default function Users() {
  const [err, setErr] = useState(""); const [reload, setReload] = useState(0);
  const [view, setView] = useState<string | null>(null);
  async function lock(id: string, locked: boolean, email: string) {
    if (!confirm(`${locked ? "Khóa" : "Mở khóa"} tài khoản ${email}?`)) return;
    setErr(""); const r = await fetch("/api/admin/users/" + id, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locked }) });
    if (r.ok) setReload((n) => n + 1); else setErr((await r.json()).error);
  }
  return <main><PageHeader title="Quản lý người dùng" desc="Tìm tài khoản theo email hoặc tên, xem thông tin và khóa tài khoản vi phạm. Tài khoản Admin không khóa được." />
    {err && <Notice tone="error" className="mb-4">{err}</Notice>}
    <DataTable url="/api/admin/users" search="Tìm email hoặc tên..." reload={reload} onRow={(u) => setView(u.id)} cols={[
      { key: "name", label: "Người dùng", fmt: (v, u) => <div className="flex min-w-[14rem] items-center gap-3"><Avatar name={v || u.email} src={u.avatar} size={36} /><div className="min-w-0"><p className="truncate font-semibold">{v || "—"}</p><p className="truncate text-xs text-muted">{u.email}</p></div></div> },
      { key: "role", label: "Vai trò", fmt: (v) => <RoleBadge role={v} /> },
      { key: "locked", label: "Trạng thái", fmt: (v) => v ? <Badge tone="red">Đã khóa</Badge> : <Badge tone="green">Hoạt động</Badge> },
      { key: "id", label: "", fmt: (_, u) => <div className="flex justify-end gap-2"><button type="button" onClick={() => setView(u.id)} aria-label={`Xem thông tin ${u.email}`} className="btn-ghost btn-sm">Xem</button>
        {u.role !== "ADMIN" && <button onClick={() => lock(u.id, !u.locked, u.email)} className={"btn-sm whitespace-nowrap " + (u.locked ? "btn-ok" : "btn-danger")}>{u.locked ? "Mở khóa" : "Khóa"}</button>}</div> },
    ]} />
    {view && <UserDetail id={view} onClose={() => setView(null)} />}</main>;
}
