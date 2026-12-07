import Link from "next/link";
export default function NotFound() {
  return <main className="card mx-auto mt-16 max-w-md p-8 text-center"><h1 className="mb-4 text-4xl">Không tìm thấy trang</h1><p className="mt-2 text-sm opacity-80">Trang bạn tìm không tồn tại, đã bị ẩn hoặc sự kiện không còn mở bán.</p><Link href="/events" className="mt-4 inline-block text-azure underline">Xem các sự kiện đang mở bán</Link></main>;
}
