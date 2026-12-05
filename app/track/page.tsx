"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import {
  formatMoney,
  statusLabels,
  statusBadgeClasses,
  type OrderStatus,
} from "@/lib/orders";
import { appSwal } from "@/lib/swal";

type StoredOrder = {
  orderId: number;
  customerName: string;
  createdAt: string;
  total: number;
};

type LiveOrder = StoredOrder & {
  status: OrderStatus | null;
};

export default function TrackOrderSearchPage() {
  const router = useRouter();
  const [searchId, setSearchId] = useState("");
  const [orders, setOrders] = useState<LiveOrder[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadRecentOrders() {
      let storedList: StoredOrder[] = [];
      try {
        const raw = localStorage.getItem("my_order_history");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            storedList = parsed;
          }
        }
      } catch {
        storedList = [];
      }

      if (storedList.length === 0) {
        if (!isCancelled) {
          setOrders([]);
          setLoadingHistory(false);
        }
        return;
      }

      // เช็กสถานะล่าสุดของแต่ละออเดอร์จาก API
      const results = await Promise.all(
        storedList.map(async (item): Promise<{ live: LiveOrder; exists: boolean }> => {
          try {
            const res = await fetch(`/api/orders/${item.orderId}`);
            if (res.status === 404) {
              return { live: { ...item, status: null }, exists: false };
            }
            if (!res.ok) {
              return { live: { ...item, status: null }, exists: true };
            }
            const data = await res.json();
            return {
              live: {
                orderId: data.id,
                customerName: data.customerName,
                createdAt: data.createTime || item.createdAt,
                total: data.total,
                status: data.status as OrderStatus,
              },
              exists: true,
            };
          } catch {
            return { live: { ...item, status: null }, exists: true };
          }
        })
      );

      // ตัดออเดอร์ที่ไม่มีในฐานข้อมูลแล้วออกจาก localStorage
      const validOrders = results.filter((r) => r.exists).map((r) => r.live);
      if (validOrders.length !== storedList.length) {
        try {
          const toStore: StoredOrder[] = validOrders.map(({ orderId, customerName, createdAt, total }) => ({
            orderId,
            customerName,
            createdAt,
            total,
          }));
          localStorage.setItem("my_order_history", JSON.stringify(toStore));
        } catch {
          // ignore localStorage error
        }
      }

      if (!isCancelled) {
        setOrders(validOrders);
        setLoadingHistory(false);
      }
    }

    loadRecentOrders();

    // รีเฟรชสถานะอัตโนมัติทุก 6 วินาที เฉพาะเมื่อยังมีออเดอร์ค้างอยู่
    const timer = setInterval(() => {
      loadRecentOrders();
    }, 6000);

    return () => {
      isCancelled = true;
      clearInterval(timer);
    };
  }, []);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const cleanId = searchId.trim().replace("#", "");
    if (!cleanId || isNaN(Number(cleanId))) {
      await appSwal.fire({
        icon: "warning",
        title: "หมายเลขออเดอร์ไม่ถูกต้อง",
        text: "กรุณาระบุหมายเลขออเดอร์เป็นตัวเลข เช่น 1, 2, 3",
      });
      return;
    }
    router.push(`/track/${cleanId}`);
  }

  function clearCompletedOrders() {
    const remaining = orders.filter((o) => o.status !== "completed");
    setOrders(remaining);
    try {
      const toStore: StoredOrder[] = remaining.map(({ orderId, customerName, createdAt, total }) => ({
        orderId,
        customerName,
        createdAt,
        total,
      }));
      localStorage.setItem("my_order_history", JSON.stringify(toStore));
    } catch {
      // ignore localStorage error
    }
  }

  const activeOrders = orders.filter((o) => o.status !== "completed");
  const completedOrders = orders.filter((o) => o.status === "completed");

  return (
    <div className="max-w-xl mx-auto space-y-8 py-4">
      {/* Search Box */}
      <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 text-red-800 flex items-center justify-center">
            <Search className="w-7 h-7" />
          </div>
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
              className="w-full pl-9 pr-4 py-3.5 rounded-2xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-red-700 focus:border-red-700 text-base font-bold text-stone-800"
            />
          </div>

          <button
            type="submit"
            className="cursor-pointer w-full py-3.5 px-4 rounded-2xl font-extrabold text-white bg-red-800 hover:bg-red-700 transition shadow-md shadow-red-800/30 text-base"
          >
            ค้นหาออเดอร์
          </button>
        </form>
      </div>

      {/* Active Orders */}
      {!loadingHistory && activeOrders.length > 0 && (
        <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm space-y-4">
          <h2 className="font-extrabold text-base text-stone-800 flex items-center gap-2">
            <span>🕒</span>
            <span>ออเดอร์ที่กำลังดำเนินการ ({activeOrders.length})</span>
          </h2>

          <div className="divide-y divide-stone-100">
            {activeOrders.map((item) => (
              <Link
                key={item.orderId}
                href={`/track/${item.orderId}`}
                className="py-3.5 flex items-center justify-between gap-3 group hover:bg-amber-50/50 -mx-2 px-2 rounded-xl transition"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-stone-900 group-hover:text-red-800 text-sm">
                      ออเดอร์ #{item.orderId} · {item.customerName}
                    </p>
                    {item.status && (
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                          statusBadgeClasses[item.status]
                        }`}
                      >
                        {item.status === "ready" ? "🔔 พร้อมรับอาหาร" : statusLabels[item.status]}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-400">
                    {new Date(item.createdAt).toLocaleDateString("th-TH", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-extrabold text-sm text-red-800">{formatMoney(item.total)}</p>
                  <span className="text-xs text-stone-500 group-hover:underline">ดูสถานะ →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Completed Orders History */}
      {!loadingHistory && completedOrders.length > 0 && (
        <div className="bg-stone-50 rounded-3xl border border-stone-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-stone-600 flex items-center gap-2">
              <span>✅</span>
              <span>ออเดอร์ที่ส่งมอบแล้ว ({completedOrders.length})</span>
            </h2>
            <button
              type="button"
              onClick={clearCompletedOrders}
              className="cursor-pointer text-xs font-semibold text-stone-500 hover:text-red-700 hover:underline transition"
            >
              ล้างประวัติ
            </button>
          </div>

          <div className="divide-y divide-stone-200/70">
            {completedOrders.map((item) => (
              <Link
                key={item.orderId}
                href={`/track/${item.orderId}`}
                className="py-3 flex items-center justify-between gap-3 group hover:bg-white -mx-2 px-2 rounded-xl transition opacity-80 hover:opacity-100"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-stone-700 group-hover:text-stone-900 text-sm">
                      ออเดอร์ #{item.orderId} · {item.customerName}
                    </p>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200">
                      ✓ ส่งมอบแล้ว
                    </span>
                  </div>
                  <p className="text-xs text-stone-400">
                    {new Date(item.createdAt).toLocaleDateString("th-TH", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-sm text-stone-600">{formatMoney(item.total)}</p>
                  <span className="text-xs text-stone-400 group-hover:underline">ดูใบเสร็จ &gt;</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Return to Menu */}
      <div className="text-center">
        <Link href="/" className="text-sm font-bold text-stone-600 hover:underline">
          ← กลับไปหน้าเลือกเมนูอาหาร
        </Link>
      </div>
    </div>
  );
}
