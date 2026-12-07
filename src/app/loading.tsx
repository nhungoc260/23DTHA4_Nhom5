import { Skeleton } from "@/components/Skeleton";
export default function Loading() {
  return <div role="status" aria-label="Đang tải" className="grid gap-5 py-10 sm:grid-cols-2 lg:grid-cols-3">
    {[0, 1, 2].map((i) => <div key={i} className="card p-3"><Skeleton className="aspect-[4/5]" /><Skeleton className="mt-3 h-4 w-2/3" /><Skeleton className="mt-2 h-4 w-1/2" /></div>)}</div>;
}
