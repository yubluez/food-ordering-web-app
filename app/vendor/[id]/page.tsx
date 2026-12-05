"use client";

import Link from "next/link";
import { useState, useEffect, use } from "react";
import {
  formatMoney,
  statuses,
  statusLabels,
  nextStatusMap,
  nextActionLabels,
  type OrderStatus,
} from "@/lib/orders";

type OrderItem = {
  id: number;
  name: string;
  foodId: number;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

type OrderDetail = {
  id: number;
  customerName: string;
  total: number;
  status: OrderStatus;
  createTime: string;
  items: OrderItem[];
};

const stepDescriptions: Record<OrderStatus, string> = {
  pending: "ออเดอร์ใหม่เข้ามาแล้ว กดปุ่มด้านล่างเพื่อเริ่มทำอาหาร",
  preparing: "กำลังปรุงอาหารอยู่ กดปุ่มด้านล่างเมื่อทำเสร็จพร้อมเสิร์ฟ",
  ready: "อาหารพร้อมให้ลูกค้ารับแล้ว กดปุ่มด้านล่างเมื่อส่งมอบให้ลูกค้า",
  completed: "ส่งมอบอาหารให้ลูกค้าเรียบร้อยแล้ว",
};

export default function VendorOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // ตรวจสอบสถานะล็อกอินร้านค้าหลัง mount (ป้องกัน hydration mismatch)
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const loggedIn = sessionStorage.getItem("vendor_auth") === "true";
      setIsAuthenticated(loggedIn);
      setAuthReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // ดึงข้อมูลรายละเอียดออเดอร์จาก API GET /api/orders/[id]
  useEffect(() => {
    if (!authReady || !isAuthenticated) return;

    let isCancelled = false;
    let isCompleted = false;

    async function loadOrder() {
      try {
        const res = await fetch(`/api/orders/${id}`);
        if (!res.ok) {
          if (res.status === 404) throw new Error("ไม่พบหมายเลขออเดอร์นี้ในระบบ");
          throw new Error("ไม่สามารถดึงข้อมูลออเดอร์ได้");
        }
        const data: OrderDetail = await res.json();
        if (!isCancelled) {
          setOrder(data);
          setError(null);
          setLastRefreshed(new Date());
          isCompleted = data.status === "completed";
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการโหลดข้อมูล");
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadOrder();

    const timer = setInterval(() => {
      if (!isCompleted) {
        loadOrder();
      }
    }, 6000);

    return () => {
      isCancelled = true;
      clearInterval(timer);
    };
  }, [id, authReady, isAuthenticated, refreshKey]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordInput.trim()) return;

    try {
      setLoggingIn(true);
      setLoginError(null);

      const res = await fetch("/api/vendor/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "รหัสผ่านไม่ถูกต้อง");
      }

      sessionStorage.setItem("vendor_auth", "true");
      setIsAuthenticated(true);
      setPasswordInput("");
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการตรวจสอบรหัสผ่าน");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleAdvanceStatus() {
    if (!order) return;
    const nextStatus = nextStatusMap[order.status];
    if (!nextStatus) return;

    try {
      setUpdating(true);
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "เกิดข้อผิดพลาดในการเปลี่ยนสถานะ");
      }

      setOrder((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      setLastRefreshed(new Date());
      setRefreshKey((k) => k + 1);
    } catch (err: unknown) {
      alert(err instanceof Error ? `เปลี่ยนสถานะไม่สำเร็จ: ${err.message}` : "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ");
    } finally {
      setUpdating(false);
    }
  }

  if (!authReady) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-stone-600">
        <div className="w-10 h-10 border-4 border-red-700 border-t-transparent rounded-full animate-spin"></div>
        <p className="font-semibold text-base">กำลังตรวจสอบสิทธิ์ร้านค้า...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-12">
        <div className="bg-white rounded-3xl border border-stone-200 p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <span className="text-4xl block">🔒</span>
            <span className="text-xs font-bold px-2.5 py-1 bg-red-100 text-red-800 rounded-full inline-block">
              เฉพาะแม่ค้า / ร้านค้า
            </span>
            <h1 className="text-2xl font-black text-stone-900 mt-2">
              เข้าสู่ระบบเพื่อจัดการออเดอร์ #{id}
            </h1>
            <p className="text-xs text-stone-500">
              กรุณากรอกรหัสผ่านร้านค้าเพื่อดูรายละเอียดและอัปเดตสถานะอาหาร
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="vendorPassword" className="block text-xs font-bold text-stone-700">
                รหัสผ่านร้านค้า
              </label>
              <input
                id="vendorPassword"
                type="password"
                required
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="กรอกรหัสผ่านร้านค้า"
                className="w-full px-4 py-3 rounded-2xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-700 focus:border-stone-700 text-sm font-medium"
              />
            </div>

            {loginError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-semibold">
                ⚠️ {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="cursor-pointer disabled:cursor-not-allowed w-full py-3.5 px-4 rounded-2xl font-bold text-white bg-red-800 hover:bg-red-700 transition shadow-md shadow-red-600/30 text-sm disabled:opacity-50"
            >
              {loggingIn ? "กำลังตรวจสอบ..." : "เข้าสู่ระบบร้านค้า"}
            </button>
          </form>

          <div className="text-center pt-2">
            <Link href="/vendor" className="text-xs font-semibold text-stone-500 hover:text-stone-700">
              ← กลับหน้าแดชบอร์ดร้านค้า
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-stone-600">
        <div className="w-10 h-10 border-4 border-red-700 border-t-transparent rounded-full animate-spin"></div>
        <p className="font-semibold text-base">กำลังโหลดรายละเอียดออเดอร์ #{id}...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="bg-white border border-stone-200 p-8 rounded-3xl text-center max-w-md mx-auto my-12 shadow-sm space-y-4">
        <span className="text-4xl block">⚠️</span>
        <h2 className="text-xl font-bold text-stone-900">ไม่พบออเดอร์</h2>
        <p className="text-sm text-stone-500">{error || "ไม่พบข้อมูลออเดอร์นี้ในระบบ"}</p>
        <div className="pt-2 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRefreshKey((k) => k + 1);
            }}
            className="cursor-pointer py-2.5 px-4 bg-red-800 text-white font-bold rounded-xl hover:bg-red-700 transition"
          >
            ลองโหลดอีกครั้ง
          </button>
          <Link href="/vendor" className="py-2 text-sm text-stone-600 hover:underline">
            &lt; กลับหน้าแดชบอร์ดร้านค้า
          </Link>
        </div>
      </div>
    );
  }

  const currentStepIndex = statuses.indexOf(order.status);
  const nextStatus = nextStatusMap[order.status];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Main Detail Card (คล้ายหน้า /track/[id] เพื่อให้แม่ค้าดูและกดได้สะดวก) */}
      <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-100 pb-5">
          <div>
            <span className="text-xs font-bold px-2.5 py-1 bg-red-100 text-red-800 rounded-full">
              สำหรับร้านค้า · รายละเอียดออเดอร์
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-stone-900 mt-2">
              ออเดอร์ #{order.id}
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              ชื่อลูกค้า: <strong className="text-stone-800">{order.customerName}</strong>
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs text-stone-400 block">เวลาสั่ง</span>
            <span className="text-sm font-semibold text-stone-700">
              {order.createTime
                ? new Date(order.createTime).toLocaleTimeString("th-TH", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "-"}
            </span>
          </div>
        </div>

        {/* Status Banner when Completed */}
        {order.status === "completed" && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-4 rounded-2xl flex items-center gap-3">
            <span className="text-3xl">✅</span>
            <div>
              <p className="font-extrabold text-base">ส่งมอบอาหารเรียบร้อยแล้ว</p>
              <p className="text-xs text-emerald-800">ออเดอร์นี้ดำเนินการครบทุกขั้นตอนแล้วครับ</p>
            </div>
          </div>
        )}

        {/* 4-Step Visual Workflow Progress Bar */}
        <div>
          <h2 className="text-sm font-bold text-stone-700 mb-4 flex items-center justify-between">
            <span>สถานะการดำเนินการ</span>
            <span className="text-xs text-stone-400 font-normal">
              อัปเดตล่าสุด: {lastRefreshed ? lastRefreshed.toLocaleTimeString("th-TH") : "-"}
            </span>
          </h2>

          <div className="grid grid-cols-4 gap-2 text-center">
            {statuses.map((step, index) => {
              const isPast = index < currentStepIndex;
              const isCurrent = index === currentStepIndex;
              const isDone = isPast || (isCurrent && order.status === "completed");

              let circleColor = "bg-stone-100 text-stone-400 border-stone-200";
              let textColor = "text-stone-400 font-semibold";

              if (isDone) {
                circleColor = "bg-emerald-500 text-white border-emerald-500";
                textColor = isCurrent ? "text-emerald-700 font-black" : "text-emerald-700 font-semibold";
              } else if (isCurrent) {
                circleColor = "bg-red-700 text-white border-red-700 ring-4 ring-red-100";
                textColor = "text-red-800 font-black";
              }

              return (
                <div key={step} className="flex flex-col items-center space-y-1.5">
                  <div
                    className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 flex items-center justify-center font-bold text-sm transition-all ${circleColor}`}
                  >
                    {isDone ? "✓" : index + 1}
                  </div>
                  <span className={`text-[11px] sm:text-xs leading-tight ${textColor}`}>
                    {statusLabels[step].split(" ")[0]}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 p-3.5 bg-stone-50 rounded-xl text-center">
            <p className="text-xs font-semibold text-stone-600">
              {stepDescriptions[order.status]}
            </p>
          </div>
        </div>

        {/* Order Items Breakdown */}
        <div className="space-y-3 pt-4 border-t border-stone-100">
          <h3 className="font-extrabold text-sm text-stone-800">
            รายการอาหารที่สั่ง ({order.items.reduce((sum, item) => sum + item.quantity, 0)} รายการ)
          </h3>
          <div className="divide-y divide-stone-100 text-sm">
            {order.items.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-stone-900 text-base">{item.name}</p>
                  <p className="text-xs text-stone-500">
                    {formatMoney(item.unitPrice)} ×{" "}
                    <strong className="text-red-700 text-sm">{item.quantity} จาน</strong>
                  </p>
                </div>
                <span className="font-bold text-stone-800 text-base">{formatMoney(item.subtotal)}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-stone-200 flex items-center justify-between">
            <span className="font-extrabold text-base text-stone-900">ยอดรวมทั้งสิ้น</span>
            <span className="text-2xl font-black text-red-800">{formatMoney(order.total)}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col-reverse sm:flex-row gap-3">
          <Link
            href="/vendor"
            className="sm:w-44 py-3.5 px-4 rounded-xl border border-stone-300 font-bold text-stone-700 hover:bg-stone-100 transition text-sm text-center flex items-center justify-center gap-1.5"
          >
            <span>&lt;</span>
            <span>กลับแดชบอร์ด</span>
          </Link>

          {nextStatus ? (
            <button
              type="button"
              disabled={updating}
              onClick={handleAdvanceStatus}
              className={`cursor-pointer disabled:cursor-not-allowed flex-1 py-3.5 px-5 rounded-xl font-bold text-sm sm:text-base text-white transition shadow-sm active:scale-98 flex items-center justify-center gap-2 ${
                order.status === "pending"
                  ? "bg-blue-600 hover:bg-blue-700"
                  : order.status === "preparing"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-stone-800 hover:bg-stone-900"
              } disabled:opacity-50`}
            >
              {updating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>กำลังเปลี่ยนสถานะ...</span>
                </>
              ) : (
                <span>{nextActionLabels[order.status]}</span>
              )}
            </button>
          ) : (
            <div className="flex-1 py-3.5 px-4 bg-stone-100 text-stone-600 text-sm font-bold text-center rounded-xl">
              ✓ ออเดอร์นี้เสร็จสิ้นสมบูรณ์แล้ว
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
