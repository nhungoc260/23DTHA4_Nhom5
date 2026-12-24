import { describe, expect, it } from "vitest";
import QRCode from "qrcode";
import jsQR from "jsqr";
// Mã QR vé (token 72 ký tự) phải giải mã được bằng jsQR: đây là đường quét dự phòng cho iPhone.
function render(text: string, scale: number) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" }), n = qr.modules.size, q = 4, size = (n + 2 * q) * scale, px = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(y, x)) for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) { const i = (((y + q) * scale + dy) * size + (x + q) * scale + dx) * 4; px[i] = px[i + 1] = px[i + 2] = 0; }
  return { px, size };
}
describe("giải mã QR vé bằng jsQR", () => {
  const token = crypto.randomUUID() + crypto.randomUUID();
  for (const scale of [3, 5, 8]) it(`mỗi ô ${scale}px`, () => { const { px, size } = render(token, scale); expect(jsQR(px, size, size)?.data).toBe(token); });
  it("mã vé ngắn (TK...) cũng giải mã được", () => { const { px, size } = render("TK1A2B3C4D5E", 6); expect(jsQR(px, size, size)?.data).toBe("TK1A2B3C4D5E"); });
});
