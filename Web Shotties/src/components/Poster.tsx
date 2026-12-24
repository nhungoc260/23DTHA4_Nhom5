// Poster mặc định: tranh đèn sân khấu và khán giả, vẽ bằng SVG, mỗi sự kiện một bố cục cố định. Có ảnh thật thì phủ lên (alt rỗng nên ảnh lỗi vẫn thấy nền).
const PALETTES = [
  { sky: "#2A0F4F", a: "#FF4F9A", b: "#8A5CFF" },
  { sky: "#0C1F4D", a: "#35D6F5", b: "#7C4DEB" },
  { sky: "#3A0D2C", a: "#FF3DCB", b: "#4F7DFF" },
];
const seed = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
export const posterColors = (slug: string) => PALETTES[seed(slug) % PALETTES.length];

export function Poster({ slug, title, posterUrl, className = "", showTitle = true }: { slug: string; title: string; posterUrl?: string | null; className?: string; showTitle?: boolean }) {
  const p = posterColors(slug); let n = seed(slug);
  const rnd = (max: number) => { n = (n * 1103515245 + 12345) >>> 0; return (n >>> 8) % max; };
  const id = "p" + (seed(slug) % 1000000) + (showTitle ? "t" : "n");
  const beams = Array.from({ length: 6 }, (_, i) => ({ from: 40 + i * 64 + rnd(30), to: rnd(400), w: 40 + rnd(60), color: i % 2 ? p.a : p.b }));
  const heads = Array.from({ length: 22 }, (_, i) => ({ x: i * 19 + rnd(10), y: 452 + rnd(26), r: 11 + rnd(5), arm: rnd(4) === 0 }));
  return <div role="img" aria-label={"Poster " + title} className={"keep-dark relative flex aspect-[4/5] items-end overflow-hidden rounded-xl " + className} style={{ background: p.sky }}>
    {posterUrl ? <img src={posterUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" /> : <>
      <svg aria-hidden="true" viewBox="0 0 400 500" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <defs>
          {beams.map((b, i) => <linearGradient key={i} id={id + "b" + i} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={b.color} stopOpacity=".85" /><stop offset="1" stopColor={b.color} stopOpacity="0" /></linearGradient>)}
          <radialGradient id={id + "g"} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".35" stopColor={p.a} stopOpacity=".65" /><stop offset="1" stopColor={p.a} stopOpacity="0" /></radialGradient>
        </defs>
        {beams.map((b, i) => <polygon key={i} points={`${b.from - 4},-10 ${b.from + 4},-10 ${b.to + b.w},430 ${b.to - b.w},430`} fill={`url(#${id}b${i})`} opacity=".62" />)}
        <ellipse cx="200" cy="408" rx="260" ry="105" fill={`url(#${id}g)`} />
        <g fill="#0B0618">{heads.map((h, i) => <g key={i}><circle cx={h.x} cy={h.y} r={h.r} /><rect x={h.x - h.r - 4} y={h.y + h.r - 3} width={(h.r + 4) * 2} height="80" rx="12" />{h.arm && <path d={`M${h.x + 6} ${h.y + 14}L${h.x + 20} ${h.y - 34}`} stroke="#0B0618" strokeWidth="7" strokeLinecap="round" />}</g>)}</g>
      </svg>
      {showTitle && <><span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0B0618] to-transparent" /><b className="display relative p-4 text-3xl leading-none">{title}</b></>}</>}
  </div>;
}
