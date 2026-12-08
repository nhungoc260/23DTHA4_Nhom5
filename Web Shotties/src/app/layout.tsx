import "./globals.css";
import "./themes.css";
import { THEME_SCRIPT } from "@/lib/theme";
import localFont from "next/font/local";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ChatWidget } from "@/components/ChatWidget";
const font = localFont({ src: [{ path: "../../assets/fonts/BeVietnamPro-Regular.ttf", weight: "400" }, { path: "../../assets/fonts/BeVietnamPro-Bold.ttf", weight: "700" }], display: "swap", variable: "--font-body" });
export const metadata = { title: "SHOTTIES", description: "Feel the Beat. Own the Moment." };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="vi" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head><body className={`${font.className} ${font.variable}`}>
    <Header />
    <div className="page-wrap mx-auto w-full max-w-7xl px-4 pb-20">{children}</div>
    <Footer />
    <ChatWidget />
  </body></html>;
}
