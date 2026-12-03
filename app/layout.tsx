import type { Metadata } from "next";
import { Prompt } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const prompt = Prompt({
  subsets: ["thai", "latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "ครัวตามสั่ง - Food Ordering Web Application",
  description: "ระบบสั่งอาหารตามสั่งออนไลน์และจัดการออเดอร์ร้านค้า (Mini Project 019)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th">
      <body className={`${prompt.className} min-h-screen flex flex-col bg-stone-50 text-stone-900 antialiased`}>
        {/* Navigation Bar */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-xs">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-extrabold text-xl sm:text-2xl text-red-800 hover:text-red-700 transition-colors"
            >
              <span className="text-2xl">🍲</span>
              <span>ครัวตามสั่ง</span>
              <span className="text-xs bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded-full border border-red-200">
                019
              </span>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-2">
              <Link
                href="/"
                className="px-3 py-1.5 rounded-lg text-sm font-semibold text-stone-700 hover:text-red-700 hover:bg-stone-100 transition"
              >
                เมนูอาหาร
              </Link>
              <Link
                href="/track"
                className="px-3 py-1.5 rounded-lg text-sm font-semibold text-stone-700 hover:text-red-700 hover:bg-stone-100 transition"
              >
                ติดตามออเดอร์
              </Link>
              <Link
                href="/vendor"
                className="ml-1 sm:ml-2 px-3.5 py-1.5 rounded-lg text-sm font-bold bg-red-800 text-white hover:bg-red-700 shadow-xs transition"
              >
                แดชบอร์ดร้านค้า
              </Link>
            </nav>
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </div>

        {/* Footer */}
        <footer className="mt-auto border-t border-stone-200 bg-white py-6 text-center text-xs text-stone-500">
          <p>Mini Project: Food Ordering Web Application · Next.js & MySQL (Prisma)</p>
          <p className="mt-1">ตารางข้อมูล: category_019_tb · food_019_tb · order_019_tb · order_items_019_tb</p>
        </footer>
      </body>
    </html>
  );
}
