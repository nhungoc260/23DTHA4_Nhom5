import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Poster } from "@/components/Poster";
export const dynamic = "force-dynamic";
export default async function Artists() {
  const artists = await prisma.artist.findMany({ orderBy: { name: "asc" }, include: { events: { include: { event: { select: { slug: true, title: true, status: true } } } } } });
  return <main className="py-8"><h1 className="mb-6 text-center text-5xl">Nghệ sĩ</h1>
    {artists.length === 0 ? <div className="card p-8 text-center">Chưa có nghệ sĩ nào.</div> :
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{artists.map((a) => <article key={a.id} className="card card-hover relative flex items-start gap-3 p-3">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full">{a.imageUrl ? <img src={a.imageUrl} alt={a.name} loading="lazy" className="h-full w-full object-cover" /> : <Poster slug={a.slug} title={a.name} className="!aspect-square !h-full !w-full !rounded-none" showTitle={false} />}</div>
        <div className="min-w-0 flex-1"><h2 className="text-2xl"><Link href={"/artists/" + a.slug} className="after:absolute after:inset-0 after:content-['']">{a.name}</Link></h2><span className="badge">{a.genre}</span>{a.bio && <p className="mt-1.5 line-clamp-2 text-sm opacity-80">{a.bio}</p>}
        {a.events.filter((x) => x.event.status === "PUBLISHED").map((x) => <a key={x.eventId} href={"/events/" + x.event.slug} className="relative z-10 mt-2 block text-sm text-azure underline">{x.event.title}</a>)}</div></article>)}</div>}</main>;
}
