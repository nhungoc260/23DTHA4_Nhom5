/** CSV an toàn: bọc ngoặc kép, và chặn công thức Excel (ô bắt đầu bằng = + - @). BOM để Excel đọc đúng tiếng Việt. */
export const csv = (rows: (string | number | null)[][]) => "\uFEFF" + rows.map((r) => r.map((c) => {
  let s = String(c ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"';
}).join(",")).join("\r\n");
export const csvResponse = (name: string, body: string) => new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` } });
