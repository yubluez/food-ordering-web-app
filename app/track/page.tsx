"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/orders";

type RecentOrder = {
  orderId: number;
  customerName: string;
  createdAt: string;
  total: number;
};

export default function TrackOrderSearchPage() {
  const router = useRouter();
  const [searchId, setSearchId] = useState("");
  const [recentOrders] = useState<RecentOrder[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("my_order_history");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // ignore error
      }
    }
    return [];
  });

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const cleanId = searchId.trim().replace("#", "");
    if (!cleanId || isNaN(Number(cleanId))) {
      alert("กรุณาระบุหมายเลขออเดอร์เป็นตัวเลข เช่น 1, 2, 3");
      return;
    }
    router.push(`/track/${cleanId}`);
  }

  return (
    <div className="max-w-xl mx-auto space-y-8 py-4">
      {/* Search Box */}
      <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="text-center space-y-2">
          <span className="text-4xl block">🔍</span>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-900">
            ติดตามสถานะออเดอร์
          </h1>
          <p className="text-sm text-stone-500">
            กรอกหมายเลขออเดอร์ที่คุณได้รับเพื่อตรวจสอบสถานะการทำอาหาร
          </p>
        </div>

        <form onSubmit={handleSearch} className="space-y-4">
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 font-bold text-lg">
              #
            </span>
            <input
              type="number"
              min="1"
              required
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="ระบุหมายเลขออเดอร์ เช่น 1"
              className="w-full pl-9 pr-4 py-3.5 rounded-2xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-base font-bold text-stone-800"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 px-4 rounded-2xl font-extrabold text-white bg-amber-600 hover:bg-amber-700 transition shadow-md shadow-amber-600/30 text-base"
          >
            ค้นหาออเดอร์
          </button>
        </form>
      </div>

      {/* Recent Orders in LocalStorage */}
      {recentOrders.length > 0 && (
        <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm space-y-4">
          <h2 className="font-extrabold text-base text-stone-800 flex items-center gap-2">
            <span>🕒</span>
            <span>ออเดอร์ล่าสุดของเครื่องนี้</span>
          </h2>

          <div className="divide-y divide-stone-100">
            {recentOrders.map((item) => (
              <Link
                key={item.orderId}
                href={`/track/${item.orderId}`}
                className="py-3 flex items-center justify-between group hover:bg-amber-50/50 -mx-2 px-2 rounded-xl transition"
              >
                <div>
                  <p className="font-bold text-stone-900 group-hover:text-amber-600 text-sm">
                    ออเดอร์ #{item.orderId} · {item.customerName}
                  </p>
                  <p className="text-xs text-stone-400">
                    {new Date(item.createdAt).toLocaleDateString("th-TH", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-sm text-amber-700">{formatMoney(item.total)}</p>
                  <span className="text-xs text-stone-500 group-hover:underline">ดูสถานะ →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Return to Menu */}
      <div className="text-center">
        <Link href="/" className="text-sm font-bold text-amber-600 hover:underline">
          ← กลับไปหน้าเลือกเมนูอาหาร
        </Link>
      </div>
    </div>
  );
}
