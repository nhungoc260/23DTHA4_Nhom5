// Chỉ để dựng database TEST khi không chạy được `prisma db push` (ví dụ sandbox không tải được schema engine). Ở máy bạn và production hãy dùng `npm run db:push`.
import { readFileSync } from "fs";
// Dùng: node scripts/dev-ddl.mjs dmmf.json (DMMF đầy đủ lấy từ @prisma/prisma-schema-wasm get_dmmf)
const { models, enums } = JSON.parse(readFileSync(process.argv[2], "utf8")).datamodel;
const T = { String: "TEXT", Int: "INTEGER", Boolean: "BOOLEAN", DateTime: "TIMESTAMP(3)", Float: "DOUBLE PRECISION", BigInt: "BIGINT", Json: "JSONB" };
const q = (s) => `"${s}"`; const out = [];
for (const e of enums) out.push(`CREATE TYPE ${q(e.name)} AS ENUM (${e.values.map((v) => `'${v.name}'`).join(", ")});`);
const fks = [];
for (const m of models) {
  const cols = [], cons = [];
  for (const f of m.fields) {
    if (f.kind === "object") { if (f.relationFromFields?.length) fks.push(`ALTER TABLE ${q(m.name)} ADD FOREIGN KEY (${f.relationFromFields.map(q).join(", ")}) REFERENCES ${q(f.type)}(${f.relationToFields.map(q).join(", ")}) ON DELETE RESTRICT ON UPDATE CASCADE;`); continue; }
    let c = `${q(f.name)} ${f.kind === "enum" ? q(f.type) : T[f.type]}`; if (f.isRequired) c += " NOT NULL";
    const d = f.default;
    if (d !== undefined && d !== null) { if (typeof d === "object") { if (d.name === "now") c += " DEFAULT CURRENT_TIMESTAMP"; } else c += ` DEFAULT ${typeof d === "string" ? `'${d}'` : d}`; }
    if (f.isUnique) c += " UNIQUE"; cols.push(c);
  }
  const pk = m.primaryKey?.fields?.length ? m.primaryKey.fields : m.fields.filter((f) => f.isId).map((f) => f.name); cons.push(`PRIMARY KEY (${pk.map(q).join(", ")})`);
  for (const u of m.uniqueFields ?? []) cons.push(`UNIQUE (${u.map(q).join(", ")})`);
  out.push(`CREATE TABLE ${q(m.name)} (\n  ${[...cols, ...cons].join(",\n  ")}\n);`);
}
console.log(out.join("\n") + "\n" + fks.join("\n"));
