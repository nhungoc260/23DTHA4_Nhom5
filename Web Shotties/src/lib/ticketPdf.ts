import { PDFDocument, PDFFont, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import QRCode from "qrcode";
import { readFile } from "fs/promises";
import path from "path";
export type TicketPdfInput = { event: string; startsAt: Date; venue?: string | null; ticketType: string; zone?: string | null; seat?: string | null; code: string; holder: string; qrToken: string };
const font = (n: string) => readFile(path.join(process.cwd(), "assets", "fonts", n)); // Be Vietnam Pro (OFL), cùng font với website
function wrap(text: string, f: PDFFont, size: number, max: number) {
  const lines: string[] = []; let cur = "";
  for (const w of text.split(/\s+/)) { const t = cur ? cur + " " + w : w; if (f.widthOfTextAtSize(t, size) > max && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
export async function makeTicketPdf(t: TicketPdfInput) {
  const pdf = await PDFDocument.create(); pdf.registerFontkit(fontkit);
  const reg = await pdf.embedFont(await font("BeVietnamPro-Regular.ttf"), { subset: true }), bold = await pdf.embedFont(await font("BeVietnamPro-Bold.ttf"), { subset: true });
  const page = pdf.addPage([420, 640]), W = 420;
  page.drawRectangle({ x: 0, y: 0, width: W, height: 640, color: rgb(0.04, 0.04, 0.07) });
  page.drawRectangle({ x: 0, y: 558, width: W, height: 82, color: rgb(0.09, 0.06, 0.18) });
  const logo = await pdf.embedPng(await readFile(path.join(process.cwd(), "assets", "brand", "logo.png"))), logoH = 66;
  page.drawImage(logo, { x: 18, y: 566, width: (logo.width / logo.height) * logoH, height: logoH });
  page.drawText("Feel the Beat.", { x: 258, y: 603, size: 11, font: bold, color: rgb(0.92, 0.9, 1) });
  page.drawText("Own the Moment.", { x: 258, y: 587, size: 11, font: bold, color: rgb(0.92, 0.9, 1) });
  let y = 530;
  for (const l of wrap(t.event, bold, 20, W - 48)) { page.drawText(l, { x: 24, y, size: 20, font: bold, color: rgb(1, 1, 1) }); y -= 26; }
  y -= 6;
  const rows: [string, string][] = [["THỜI GIAN", t.startsAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "full", timeStyle: "short" })],
    ...(t.venue ? [["ĐỊA ĐIỂM", t.venue] as [string, string]] : []), ["LOẠI VÉ", t.ticketType + (t.zone ? " · Khu " + t.zone : "") + (t.seat ? " · Ghế " + t.seat : "")], ["KHÁCH HÀNG", t.holder], ["MÃ VÉ", t.code]];
  for (const [k, v] of rows) {
    page.drawText(k, { x: 24, y, size: 8, font: reg, color: rgb(0.17, 0.66, 1) }); y -= 14;
    for (const l of wrap(v, reg, 12, W - 48)) { page.drawText(l, { x: 24, y, size: 12, font: reg, color: rgb(0.95, 0.95, 1) }); y -= 16; }
    y -= 6;
  }
  const png = await pdf.embedPng(Buffer.from((await QRCode.toDataURL(t.qrToken, { margin: 1, width: 400 })).split(",")[1], "base64"));
  page.drawRectangle({ x: 110, y: 52, width: 200, height: 200, color: rgb(1, 1, 1) }); page.drawImage(png, { x: 116, y: 58, width: 188, height: 188 });
  page.drawText("Xuất trình mã QR này tại cổng. Mỗi vé chỉ check-in được một lần.", { x: 24, y: 28, size: 8, font: reg, color: rgb(0.7, 0.7, 0.8) });
  return pdf.save();
}
