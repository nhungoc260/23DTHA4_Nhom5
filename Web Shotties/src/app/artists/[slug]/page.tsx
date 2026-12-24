import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Poster } from "@/components/Poster";
export const dynamic = "force-dynamic";
export default async function ArtistPage({ params }: { params: Promise<{ slug: string }> }) {
  const a = await prisma.artist.findUnique({ where: { slug: (await params).slug }, include: { events: { include: { event: true } } } });
  if (!a) notFound();
  const events = a.events.map((x) => x.event).filter((e) => e.status === "PUBLISHED").sort((x, y) => x.startsAt.getTime() - y.startsAt.getTime()); // khán giả chỉ thấy sự kiện đang mở
  return <main className="mx-auto max-w-4xl py-8"><Link href="/artists" className="text-sm text-azure underline">Tất cả nghệ sĩ</Link>
    <div className="card mt-3 flex items-center gap-5 p-5 md:p-6">
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full md:h-28 md:w-28">{a.imageUrl ? <img src={a.imageUrl} alt={a.name} className="h-full w-full object-cover" /> : <Poster slug={a.slug} title={a.name} className="!aspect-square !h-full !w-full !rounded-none" showTitle={false} />}</div>
      <div className="min-w-0"><h1 className="text-5xl leading-none">{a.name}</h1><span className="badge mt-3">{a.genre}</span>{a.bio && <p className="mt-4 whitespace-pre-line text-soft">{a.bio}</p>}</div></div>
    <h2 className="mb-3 mt-8 text-3xl">Sự kiện sắp tới</h2>
    {events.length === 0 ? <div className="card p-6 text-center text-sm text-muted">Hiện chưa có sự kiện nào đang mở bán. <Link href="/events" className="text-azure underline">Xem tất cả sự kiện</Link></div> :
      <ul className="grid gap-3">{events.map((e) => <li key={e.id}><Link href={"/events/" + e.slug} className="card card-hover flex flex-wrap items-center justify-between gap-3 p-4"><span className="min-w-0"><span className="display block text-2xl leading-tight">{e.title}</span>
        <span className="text-sm text-muted">{e.city} · {e.startsAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "medium", timeStyle: "short" })}</span></span><span className="text-sm font-semibold text-azure">Xem và đặt vé</span></Link></li>)}</ul>}</main>;
}
