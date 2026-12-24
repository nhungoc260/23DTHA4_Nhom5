// Nạp concert THẬT lấy từ Ticketbox (tháng 12/2026 → tháng 2/2027): npm run db:ticketbox
// Chạy lại an toàn: sự kiện đã có thì cập nhật thông tin/ảnh/giá, không tạo trùng, không đụng số vé đã bán.
// Dữ liệu (tên, ngày giờ, địa điểm, giá, ảnh) lấy từ trang sự kiện công khai trên ticketbox.vn, kiểm tra ngày 03/12/2026.
// Ảnh poster dùng trực tiếp từ CDN của Ticketbox (salt.tkbcdn.com), không tải về.
import { prisma } from "../src/lib/prisma";
import type { SeatMap } from "../src/lib/seatMap";

// Nhiều loại vé có thể dùng chung một khu trên sơ đồ (vd. các đợt bán Standard của NTPMM): đặt `zone` giống nhau.
type Tier = { name: string; price: number; total: number; soldOut?: boolean; color: string; zone?: string };
type Show = {
  slug: string; title: string; city: string; startsAt: string; genre: string; image: string; url: string; soldOut?: boolean;
  venue: { name: string; address: string; capacity: number }; artists: string[]; about: string; tiers: Tier[]; map?: SeatMap;
};

// ---------- Vẽ sơ đồ khu vực theo ảnh sơ đồ chính thức của ban tổ chức (tọa độ trên khung rộng 1000) ----------
type Pt = [number, number];
type Blk = SeatMap["blocks"][number];
const mir = (p: Pt[]): Pt[] => p.map(([x, y]) => [1000 - x, y] as Pt).reverse();
const blk = (zone: string, points: Pt[], label = ""): Blk => ({ zone, label, points });
/** Một khối nằm bên trái và bản đối xứng bên phải (mỗi bên là một khu riêng, hoặc cùng một khu). */
const pair = (zl: string, zr: string, p: Pt[], ll = "", lr = ""): Blk[] => [blk(zl, p, ll), blk(zr, mir(p), lr)];
/** Hình quạt quanh (cx,cy): r0-r1 là khoảng cách, t0-t1 là góc lệch khỏi trục giữa (độ). Bên phải trục; dùng mir() để lấy bên trái. */
function sector(cx: number, cy: number, r0: number, r1: number, t0: number, t1: number, n = 7): Pt[] {
  const at = (r: number, d: number): Pt => [Math.round(cx + r * Math.sin((d * Math.PI) / 180)), Math.round(cy + r * Math.cos((d * Math.PI) / 180))];
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) out.push(at(r0, t0 + ((t1 - t0) * i) / n));
  for (let i = n; i >= 0; i--) out.push(at(r1, t0 + ((t1 - t0) * i) / n));
  return out;
}
const fan = (zone: string, cx: number, cy: number, r0: number, r1: number, t0: number, t1: number): Blk[] => {
  const right = sector(cx, cy, r0, r1, t0, t1);
  return [blk(zone, right), blk(zone, mir(right))];
};
const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** KOSMIK @ VEC: sân khấu chữ T, khu đứng quanh catwalk, khu ngồi hai bên và phía sau. */
const KOSMIK_MAP: SeatMap = { v: 1, stage: "t", led: true, foh: [438, 470], blocks: [
  ...pair("Home", "Home", [[336, 116], [464, 116], [464, 214], [336, 214]], "HOME 1", "HOME 2"),
  ...pair("Home", "Home", [[336, 222], [464, 222], [464, 288], [434, 306], [434, 350], [336, 350]], "HOME 3", "HOME 4"),
  ...pair("Hoa Sữa", "Hoa Sữa", rect(240, 116, 328, 350), "HOA SỮA 1", "HOA SỮA 2"),
  ...pair("Hương Ngọc Lan", "Hương Ngọc Lan", rect(150, 116, 232, 350), "HƯƠNG NGỌC LAN 1", "HƯƠNG NGỌC LAN 2"),
  ...pair("Băng Khuâng", "Băng Khuâng", rect(180, 372, 390, 470), "BĂNG KHUÂNG 1", "BĂNG KHUÂNG 2"),
  ...pair("Người Việt - VIP Lounge (ngồi)", "Người Việt - VIP Lounge (ngồi)", rect(398, 372, 496, 462), "NGƯỜI VIỆT 1", "NGƯỜI VIỆT 2"),
  blk("SpaceSpeakers - SVIP (ngồi)", rect(330, 518, 670, 596), "SPACESPEAKERS"),
  ...pair("Hanoi Flow (ngồi)", "Hanoi Flow (ngồi)", rect(170, 518, 322, 596), "HANOI FLOW 1", "HANOI FLOW 2"),
  ...pair("Trà Đá (ngồi)", "Trà Đá (ngồi)", rect(40, 116, 142, 206), "TRÀ ĐÁ 1", "TRÀ ĐÁ 2"),
  ...pair("Phố Cổ (ngồi)", "Phố Cổ (ngồi)", rect(40, 214, 142, 304), "PHỐ CỔ 1", "PHỐ CỔ 2"),
  ...pair("Nem Chua Rán (ngồi)", "Nem Chua Rán (ngồi)", rect(40, 312, 142, 402), "NEM CHUA RÁN 1", "NEM CHUA RÁN 2"),
] };

/** Circus of Friends @ Rạp xiếc Phú Thọ: các vòng cung quanh sân khấu (HAT20 sát sân khấu nhất). Sân khấu đặt phía trên. */
const CIRCUS_MAP: SeatMap = { v: 1, stage: "wide", led: false, foh: null, blocks: [
  ...fan("HAT20 (ngồi)", 500, 100, 130, 200, 4, 44), ...fan("HAT20 (ngồi)", 500, 100, 130, 200, 46, 86),
  ...fan("BUDDY (ngồi)", 500, 100, 208, 290, 4, 50),
  ...fan("SOULMATE (ngồi)", 500, 100, 208, 290, 52, 86),
  ...fan("COMPANION (ngồi)", 500, 100, 298, 340, 4, 50),
  ...fan("FRIEND (ngồi)", 500, 100, 298, 380, 52, 86),
  ...fan("FELLOW (ngồi)", 500, 100, 388, 450, 52, 86),
] };

/** Bright You @ Quảng trường Châu Âu: 9 hạng ngồi xếp thành các dải quạt từ gần ra xa sân khấu (sơ đồ mang tính minh họa). */
const BRIGHT_MAP: SeatMap = { v: 1, stage: "wide", led: true, foh: null, blocks: [
  ...fan("DIAMOND (ngồi)", 500, 110, 140, 166, 4, 76),
  ...fan("SVIP (ngồi)", 500, 110, 172, 236, 4, 36),
  ...fan("VIP (ngồi)", 500, 110, 172, 236, 38, 76), ...fan("VIP (ngồi)", 500, 110, 240, 280, 4, 36),
  ...fan("SKY (ngồi)", 500, 110, 240, 280, 38, 76), ...fan("SKY (ngồi)", 500, 110, 284, 324, 4, 36),
  ...fan("CLOUD (ngồi)", 500, 110, 284, 324, 38, 76), ...fan("CLOUD (ngồi)", 500, 110, 328, 366, 4, 36),
  ...fan("MELODY (ngồi)", 500, 110, 328, 366, 38, 76), ...fan("MELODY (ngồi)", 500, 110, 370, 408, 4, 36),
  ...fan("SOUL (ngồi)", 500, 110, 370, 408, 38, 76), ...fan("SOUL (ngồi)", 500, 110, 412, 446, 4, 36),
  ...fan("SHINE (ngồi)", 500, 110, 412, 446, 38, 76), ...fan("SHINE (ngồi)", 500, 110, 450, 484, 4, 36),
  ...fan("SUN (ngồi)", 500, 110, 450, 484, 38, 76),
] };

/** NTPMM: sân khấu chữ T, VIP A/B ôm hai bên catwalk, Standard bao quanh phía sau và hai bên, FOH ở giữa. */
const NTPMM_MAP: SeatMap = { v: 1, stage: "t", led: true, foh: [438, 560], blocks: [
  blk("VIP A", [[386, 110], [466, 110], [466, 286], [436, 300], [436, 336], [386, 336]], "VIP A"),
  blk("VIP B", mir([[386, 110], [466, 110], [466, 286], [436, 300], [436, 336], [386, 336]]), "VIP B"),
  ...pair("Standard", "Standard", [[60, 110], [378, 110], [378, 360], [430, 360], [430, 660], [60, 660]], "STANDARD", "STANDARD"),
] };

/** Anh Trai Vượt Ngàn Chông Gai (Day 3 & 4): 36 hạng quanh sân khấu chữ M. Đứng ngay dưới sân khấu, ngồi hai bên và phía sau. */
const ATVNCG_MAP: SeatMap = { v: 1, stage: "t", led: true, foh: [438, 424], blocks: [
  blk("Long Mã", [[398, 104], [466, 104], [466, 146], [398, 146]]), blk("Chiến Mã", mir([[398, 104], [466, 104], [466, 146], [398, 146]])),
  blk("Hiển Nhiên", [[398, 150], [466, 150], [466, 192], [398, 192]]), blk("Thám Hiểm", mir([[398, 150], [466, 150], [466, 192], [398, 192]])),
  blk("Làm Mạnh", [[398, 198], [466, 198], [466, 288], [436, 300], [436, 352], [398, 352]]), blk("Soạn Nhạc", mir([[398, 198], [466, 198], [466, 288], [436, 300], [436, 352], [398, 352]])),
  blk("Củi Lửa", rect(296, 110, 392, 352)), blk("Điện Ảnh", mir(rect(296, 110, 392, 352))),
  blk("Mỹ Nam", rect(244, 110, 290, 352)), blk("Hoa Lửa", mir(rect(244, 110, 290, 352))),
  blk("Ngoại Ô", rect(196, 110, 238, 352)), blk("Vinh Quy", mir(rect(196, 110, 238, 352))),
  blk("Anh Tài Lắm Chiêu (ngồi)", [[44, 150], [100, 138], [100, 282], [44, 294]]), blk("Tình Đầu Rực Cháy (ngồi)", mir([[44, 150], [100, 138], [100, 282], [44, 294]])),
  blk("Anh Tài Hào Hoa (ngồi)", [[106, 138], [160, 128], [160, 270], [106, 282]]), blk("Anh Tài Nội Lực (ngồi)", mir([[106, 138], [160, 128], [160, 270], [106, 282]])),
  blk("Quái Kiệt Mộng Mơ (ngồi)", [[44, 300], [100, 288], [100, 420], [44, 432]]), blk("Những Kẻ Lãng Du (ngồi)", mir([[44, 300], [100, 288], [100, 420], [44, 432]])),
  blk("Biệt Đội Tái Xuất (ngồi)", [[106, 288], [160, 276], [160, 408], [106, 420]]), blk("Anh Tài Tình (ngồi)", mir([[106, 288], [160, 276], [160, 408], [106, 420]])),
  blk("Nguyên Tố (ngồi)", rect(200, 410, 340, 470)), blk("Rực Rỡ (ngồi)", mir(rect(200, 410, 340, 470))),
  blk("Mỹ Mãn (ngồi)", rect(346, 410, 430, 470)), blk("Hợp Lực (ngồi)", mir(rect(346, 410, 430, 470))),
  blk("S-VIP 1 (ngồi)", rect(252, 476, 490, 510)), blk("S-VIP 2 (ngồi)", mir(rect(252, 476, 490, 510))),
  blk("Lục Lạc (ngồi)", rect(240, 520, 420, 590)), blk("Thăng Hoa (ngồi)", mir(rect(240, 520, 420, 590))),
  blk("Quý Tử (ngồi)", rect(426, 520, 574, 590)),
  blk("Hào Môn (ngồi)", rect(270, 596, 420, 662)), blk("Lẫy Lừng (ngồi)", mir(rect(270, 596, 420, 662))),
  blk("Bềnh Bồng (ngồi)", rect(426, 596, 574, 662)),
  blk("Khải Hoàn (ngồi)", rect(300, 668, 496, 730)), blk("Kỳ Tích (ngồi)", mir(rect(300, 668, 496, 730))),
  blk("Anh Chàng Nhà Bên (ngồi)", rect(330, 736, 496, 796)), blk("Tổ Đội Sóng Ngầm (ngồi)", mir(rect(330, 736, 496, 796))),
] };

const SHOWS: Show[] = [
  {
    slug: "anh-trai-vuot-ngan-chong-gai-2026-day-3-4", title: "[CONCERT] ANH TRAI VƯỢT NGÀN CHÔNG GAI 2026 - DAY 3 & DAY 4", city: "Hưng Yên",
    startsAt: "2026-12-05T18:30:00+07:00", genre: "Music Festival", url: "https://ticketbox.vn/concert-anh-trai-vuot-ngan-chong-gai-2026-day-3-day-4-26756",
    image: "https://salt.tkbcdn.com/ts/ds/10/bf/ac/cab14ea1c48446455039a912cc135fdf.png",
    venue: { name: "Vinhomes Ocean Park 3", address: "Xã Nghĩa Trụ, Tỉnh Hưng Yên", capacity: 40000 }, artists: [],
    about: "Day 3 diễn ra 05/12/2026 và Day 4 diễn ra 06/12/2026 (18:30 - 23:00). Đơn vị tổ chức: YEAH1 x 1PRODUCTION x TECHCOMBANK. Vé đã bán hết trên Ticketbox.",
    // 36 hạng vé theo bảng giá và sơ đồ chính thức của ban tổ chức (đã bán hết). Số lượng mỗi hạng là ước tính.
    tiers: [
      { name: "S-VIP 1 (ngồi)", price: 10000000, total: 150, soldOut: true, color: "#F4E04D" },
      { name: "S-VIP 2 (ngồi)", price: 10000000, total: 150, soldOut: true, color: "#F4E04D" },
      { name: "Hiển Nhiên", price: 4000000, total: 500, soldOut: true, color: "#C0392B" },
      { name: "Thám Hiểm", price: 4000000, total: 500, soldOut: true, color: "#C0392B" },
      { name: "Mỹ Mãn (ngồi)", price: 4000000, total: 500, soldOut: true, color: "#FF6FB5" },
      { name: "Hợp Lực (ngồi)", price: 4000000, total: 500, soldOut: true, color: "#FF6FB5" },
      { name: "Quý Tử (ngồi)", price: 4000000, total: 500, soldOut: true, color: "#FF6FB5" },
      { name: "Long Mã", price: 3000000, total: 300, soldOut: true, color: "#8E1B1B" },
      { name: "Chiến Mã", price: 3000000, total: 300, soldOut: true, color: "#8E1B1B" },
      { name: "Làm Mạnh", price: 3000000, total: 1500, soldOut: true, color: "#EE6A2E" },
      { name: "Soạn Nhạc", price: 3000000, total: 1500, soldOut: true, color: "#EE6A2E" },
      { name: "Nguyên Tố (ngồi)", price: 3000000, total: 500, soldOut: true, color: "#2D9CDB" },
      { name: "Rực Rỡ (ngồi)", price: 3000000, total: 500, soldOut: true, color: "#2D9CDB" },
      { name: "Lục Lạc (ngồi)", price: 3000000, total: 600, soldOut: true, color: "#2D9CDB" },
      { name: "Thăng Hoa (ngồi)", price: 3000000, total: 600, soldOut: true, color: "#2D9CDB" },
      { name: "Bềnh Bồng (ngồi)", price: 3000000, total: 600, soldOut: true, color: "#2D9CDB" },
      { name: "Hào Môn (ngồi)", price: 2500000, total: 500, soldOut: true, color: "#3D5BD9" },
      { name: "Lẫy Lừng (ngồi)", price: 2500000, total: 500, soldOut: true, color: "#3D5BD9" },
      { name: "Củi Lửa", price: 2000000, total: 1500, soldOut: true, color: "#B5651D" },
      { name: "Điện Ảnh", price: 2000000, total: 1500, soldOut: true, color: "#B5651D" },
      { name: "Khải Hoàn (ngồi)", price: 2000000, total: 600, soldOut: true, color: "#35309A" },
      { name: "Kỳ Tích (ngồi)", price: 2000000, total: 600, soldOut: true, color: "#35309A" },
      { name: "Biệt Đội Tái Xuất (ngồi)", price: 2000000, total: 400, soldOut: true, color: "#8FD6B0" },
      { name: "Anh Tài Tình (ngồi)", price: 2000000, total: 400, soldOut: true, color: "#8FD6B0" },
      { name: "Mỹ Nam", price: 1500000, total: 900, soldOut: true, color: "#F0C75E" },
      { name: "Hoa Lửa", price: 1500000, total: 900, soldOut: true, color: "#F0C75E" },
      { name: "Anh Chàng Nhà Bên (ngồi)", price: 1500000, total: 500, soldOut: true, color: "#2A2A7A" },
      { name: "Tổ Đội Sóng Ngầm (ngồi)", price: 1500000, total: 500, soldOut: true, color: "#2A2A7A" },
      { name: "Quái Kiệt Mộng Mơ (ngồi)", price: 1500000, total: 300, soldOut: true, color: "#1F8F86" },
      { name: "Những Kẻ Lãng Du (ngồi)", price: 1500000, total: 300, soldOut: true, color: "#1F8F86" },
      { name: "Anh Tài Hào Hoa (ngồi)", price: 1500000, total: 250, soldOut: true, color: "#35B8A0" },
      { name: "Anh Tài Nội Lực (ngồi)", price: 1500000, total: 250, soldOut: true, color: "#35B8A0" },
      { name: "Ngoại Ô", price: 1000000, total: 1000, soldOut: true, color: "#A58BDB" },
      { name: "Vinh Quy", price: 1000000, total: 1000, soldOut: true, color: "#A58BDB" },
      { name: "Anh Tài Lắm Chiêu (ngồi)", price: 1000000, total: 250, soldOut: true, color: "#4FA84F" },
      { name: "Tình Đầu Rực Cháy (ngồi)", price: 1000000, total: 250, soldOut: true, color: "#4FA84F" },
    ],
    map: ATVNCG_MAP,
  },
  {
    slug: "kosmik-live-concert-2026-in-hanoi-homecoming", title: "KOSMIK LIVE CONCERT 2026 IN HANOI: HOMECOMING", city: "Hà Nội",
    startsAt: "2026-12-12T18:00:00+07:00", genre: "Hip-hop", url: "https://ticketbox.vn/kosmik-live-concert-2026-in-hanoi-26701",
    image: "https://salt.tkbcdn.com/ts/ds/72/a1/4f/6faa7e2fd828dd9d78a4d3be80323d7e.png",
    venue: { name: "Trung tâm Triển lãm Việt Nam (VEC)", address: "Đường Cầu Tứ Liên, Xã Đông Anh, Thành phố Hà Nội", capacity: 15000 }, artists: ["SOOBIN", "Binz", "Cường Seven"],
    about: "18:00 - 23:00, 12/12/2026. Nghệ sĩ tham gia: SOOBIN, Binz, Cường Seven và nhiều nghệ sĩ khác. Đơn vị: SpaceSpeakers Label.",
    tiers: [
      // 10 hạng vé theo thông báo của ban tổ chức (6 ngồi, 4 đứng). Số lượng mỗi hạng là ước tính vì ban tổ chức không công bố.
      { name: "Người Việt - VIP Lounge (ngồi)", price: 10000000, total: 100, color: "#D9F05A" },
      { name: "SpaceSpeakers - SVIP (ngồi)", price: 8000000, total: 200, color: "#2FC9A8" },
      { name: "Hanoi Flow (ngồi)", price: 3500000, total: 800, color: "#2E8B57" },
      { name: "Phố Cổ (ngồi)", price: 2000000, total: 1000, color: "#6FB7E0" },
      { name: "Nem Chua Rán (ngồi)", price: 1500000, total: 1200, color: "#B66FC9" },
      { name: "Trà Đá (ngồi)", price: 1500000, total: 1200, color: "#5BAA62" },
      { name: "Home", price: 2200000, total: 1500, color: "#E5484D" },
      { name: "Hoa Sữa", price: 1500000, total: 2000, color: "#E8D9A8" },
      { name: "Hương Ngọc Lan", price: 1000000, total: 2500, color: "#FF9C6B" },
      { name: "Băng Khuâng", price: 800000, total: 3000, color: "#3B63E0" },
    ],
    map: KOSMIK_MAP,
  },
  {
    slug: "ha-anh-tuan-circus-of-friends", title: "HÀ ANH TUẤN EXCLUSIVE CONCERT \"CIRCUS OF FRIENDS\"", city: "TP.HCM",
    startsAt: "2026-12-17T20:00:00+07:00", genre: "Pop", url: "https://ticketbox.vn/circus-of-friends-26766",
    image: "https://salt.tkbcdn.com/ts/ds/50/1b/3b/f0d15189766dfc688a507f3a19b0cbd6.jpg",
    venue: { name: "Rạp xiếc và Biểu diễn đa năng Phú Thọ", address: "Đường Lữ Gia, Phường Phú Thọ, TP. Hồ Chí Minh", capacity: 3000 }, artists: ["Hà Anh Tuấn"],
    about: "20:00 - 22:00, 17/12/2026. Tổ chức & sản xuất: VIET VISION - STORII. Vé cứng, chỉ bán trên Ticketbox.",
    tiers: [
      // 6 hạng vé theo sơ đồ ban tổ chức công bố (khoảng 2.000 chỗ ngồi). Số lượng mỗi hạng là ước tính.
      { name: "HAT20 (ngồi)", price: 5200000, total: 100, color: "#E3262B" },
      { name: "SOULMATE (ngồi)", price: 4000000, total: 200, color: "#F28B1F" },
      { name: "BUDDY (ngồi)", price: 3000000, total: 300, color: "#F5C21B" },
      { name: "COMPANION (ngồi)", price: 2500000, total: 400, color: "#6CB33F" },
      { name: "FRIEND (ngồi)", price: 1800000, total: 500, color: "#1E9FD6" },
      { name: "FELLOW (ngồi)", price: 1200000, total: 500, color: "#9AA0A6" },
    ],
    map: CIRCUS_MAP,
  },
  {
    slug: "quoc-thien-ha-nhi-bright-you", title: "QUỐC THIÊN - HÀ NHI - BRIGHT YOU", city: "Hải Phòng",
    startsAt: "2026-12-26T17:30:00+07:00", genre: "Pop", url: "https://ticketbox.vn/ha-nhi-bright-you-26770",
    image: "https://salt.tkbcdn.com/ts/ds/b4/f7/5f/4d86a99377da8edf3d7c3279d771eb1f.png",
    venue: { name: "Quảng trường Châu Âu - Royal Square", address: "Thành phố đảo, Phường Thủy Nguyên, Thành phố Hải Phòng", capacity: 5000 }, artists: ["Quốc Thiên", "Hà Nhi"],
    about: "17:30 - 22:00, 26/12/2026. Đơn vị tổ chức: Công ty Cổ phần Sky Melody.",
    // 9 hạng ngồi theo bảng giá và sơ đồ ban tổ chức công bố. Số lượng mỗi hạng là ước tính.
    tiers: [
      { name: "DIAMOND (ngồi)", price: 4500000, total: 100, color: "#6DB8C6" },
      { name: "SVIP (ngồi)", price: 3300000, total: 250, color: "#B7CDF2" },
      { name: "VIP (ngồi)", price: 3000000, total: 400, color: "#E8566B" },
      { name: "SKY (ngồi)", price: 2700000, total: 450, color: "#FF9150" },
      { name: "CLOUD (ngồi)", price: 2400000, total: 450, color: "#C47DFF" },
      { name: "MELODY (ngồi)", price: 2200000, total: 450, color: "#19D9E8" },
      { name: "SOUL (ngồi)", price: 1500000, total: 500, color: "#A9D79B" },
      { name: "SHINE (ngồi)", price: 1250000, total: 500, color: "#F07C00" },
      { name: "SUN (ngồi)", price: 800000, total: 600, color: "#3F78E0" },
    ],
    map: BRIGHT_MAP,
  },
  {
    slug: "nhung-thanh-pho-mo-mang-year-end-2026-ha-noi", title: "[Hà Nội] Những Thành Phố Mơ Màng Year End 2026", city: "Hà Nội",
    startsAt: "2027-01-17T16:00:00+07:00", genre: "Music Festival", url: "https://ticketbox.vn/ntpmm-year-end-hanoi-2026-26645",
    image: "https://salt.tkbcdn.com/ts/ds/ef/28/0b/c6292332ce87884b183c77f9dd8e2c88.png",
    venue: { name: "Trung tâm Triển lãm Việt Nam (VEC) - Sân Bắc", address: "Đường Cầu Tứ Liên, Xã Đông Anh, Thành phố Hà Nội", capacity: 20000 }, artists: [],
    about: "16:00 - 22:30, 17/01/2027. Chuỗi sự kiện âm nhạc Những Thành Phố Mơ Màng. Các đợt Opening Round và Spotlight Round đã hết vé, đang mở đợt Final Round.",
    // Ba đợt bán Standard dùng chung một khu "Standard" trên sơ đồ. VIP A/B theo sơ đồ chuỗi NTPMM; giá và số lượng VIP là ước tính.
    tiers: [
      { name: "General - Opening Round", zone: "Standard", price: 499000, total: 2000, soldOut: true, color: "#8B7CF0" },
      { name: "General - Spotlight Round", zone: "Standard", price: 755000, total: 2000, soldOut: true, color: "#8B7CF0" },
      { name: "General - Final Round", zone: "Standard", price: 899000, total: 3000, color: "#8B7CF0" },
      { name: "VIP A", price: 1200000, total: 300, color: "#F4D03F" },
      { name: "VIP B", price: 1200000, total: 300, color: "#F4D03F" },
    ],
    map: NTPMM_MAP,
  },
];

const DEMO_SLUGS = ["neon-nights-hcm", "indie-waves-hn", "edm-skyline-dn", "demo-showcase-hcm"];
const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" } });
  if (!admin) throw new Error("Chưa có tài khoản Admin. Chạy npm run db:seed (hoặc db:demo) trước.");
  for (const name of ["Pop", "Rock", "EDM", "Hip-hop", "Indie", "R&B", "Acoustic", "Music Festival"]) await prisma.genre.upsert({ where: { name }, update: {}, create: { name } });

  for (const s of SHOWS) {
    const genre = await prisma.genre.findUnique({ where: { name: s.genre } });
    let venue = await prisma.venue.findFirst({ where: { name: s.venue.name, city: s.city } });
    if (!venue) venue = await prisma.venue.create({ data: { ...s.venue, city: s.city, status: "APPROVED", createdById: admin.id } });
    const desc = s.about;
    const data = { title: s.title, city: s.city, startsAt: new Date(s.startsAt), status: "PUBLISHED" as const, posterUrl: s.image, bannerUrl: s.image, description: desc, genreId: genre?.id ?? null, venueId: venue.id, organizerId: admin.id };
    const ev = await prisma.event.upsert({ where: { slug: s.slug }, update: data, create: { slug: s.slug, saleStartsAt: new Date("2026-11-01T00:00:00+07:00"), ...data } });

    for (const t of s.tiers) {
      const zoneName = t.zone ?? t.name, zoneCap = s.tiers.filter((x) => (x.zone ?? x.name) === zoneName).reduce((n, x) => n + x.total, 0);
      const zone = await prisma.eventZone.upsert({ where: { eventId_name: { eventId: ev.id, name: zoneName } }, update: { color: t.color, capacity: zoneCap }, create: { eventId: ev.id, name: zoneName, color: t.color, capacity: zoneCap } });
      const have = await prisma.ticketType.findFirst({ where: { eventId: ev.id, name: t.name } });
      if (have) await prisma.ticketType.update({ where: { id: have.id }, data: { priceVnd: t.price, zoneId: zone.id } });
      else await prisma.ticketType.create({ data: { eventId: ev.id, name: t.name, priceVnd: t.price, total: t.total, sold: t.soldOut ? t.total : 0, zoneId: zone.id } });
    }
    // Dọn khu/loại vé cũ không còn trong danh sách (vd. "Giá từ" của bản trước). Loại vé đã có đơn thì giữ nguyên để không mất dữ liệu.
    const keepTypes = s.tiers.map((t) => t.name), keepZones = s.tiers.map((t) => t.zone ?? t.name);
    for (const tt of await prisma.ticketType.findMany({ where: { eventId: ev.id, name: { notIn: keepTypes } } })) {
      try { await prisma.ticketType.delete({ where: { id: tt.id } }); } catch { console.log(`Giữ lại "${tt.name}" vì đã có đơn hàng.`); }
    }
    for (const z of await prisma.eventZone.findMany({ where: { eventId: ev.id, name: { notIn: keepZones } } })) {
      try { await prisma.eventZone.delete({ where: { id: z.id } }); } catch { /* còn loại vé dùng khu này */ }
    }
    // Sơ đồ khu vực vẽ theo ảnh sơ đồ chính thức; không có thì trang sự kiện tự dựng bố cục.
    if (s.map) await prisma.event.update({ where: { id: ev.id }, data: { seatMap: s.map } });
    for (const name of s.artists) {
      const slug = `tb-${slugify(name)}`;
      const artist = await prisma.artist.upsert({ where: { slug }, update: {}, create: { slug, name, genre: s.genre, bio: `Nghệ sĩ tham gia ${s.title} theo thông tin trên Ticketbox.` } });
      await prisma.eventArtist.upsert({ where: { eventId_artistId: { eventId: ev.id, artistId: artist.id } }, update: {}, create: { eventId: ev.id, artistId: artist.id } });
    }
    console.log(`OK  ${s.startsAt.slice(0, 10)}  ${s.city.padEnd(9)} ${s.title}`);
  }
  // Ẩn các show hư cấu khỏi trang công khai (chuyển về Nháp). Không xóa, nên đơn hàng thử vẫn còn nguyên.
  const hid = await prisma.event.updateMany({ where: { slug: { in: DEMO_SLUGS }, status: "PUBLISHED" }, data: { status: "DRAFT" } });
  if (hid.count) console.log(`Đã ẩn ${hid.count} show mẫu hư cấu (chuyển về Nháp).`);
}
main().catch((e) => { console.error("LỖI:", (e as Error).message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
