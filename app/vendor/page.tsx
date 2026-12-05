"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import {
  formatMoney,
  statusLabels,
  statusBadgeClasses,
  nextStatusMap,
  nextActionLabels,
  type OrderStatus,
} from "@/lib/orders";
import { appSwal } from "@/lib/swal";

type OrderItem = {
  id: number;
  name: string;
  foodId: number;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

type Order = {
  id: number;
  customerName: string;
  total: number;
  status: OrderStatus;
  createTime: string;
  items: OrderItem[];
};

type StatusCounts = {
  all: number;
  pending: number;
  preparing: number;
  ready: number;
  completed: number;
};

export default function VendorDashboardPage() {
  // ตรวจสอบสถานะการเข้าสู่ระบบจาก sessionStorage
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("vendor_auth") === "true";
    }
    return false;
  });

  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // ข้อมูลออเดอร์ในแดชบอร์ด
  const [orders, setOrders] = useState<Order[]>([]);
  const [counts, setCounts] = useState<StatusCounts>({
    all: 0,
    pending: 0,
    preparing: 0,
    ready: 0,
    completed: 0,
  });
  const [currentFilter, setCurrentFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // ฟังก์ชันเข้าสู่ระบบร้านค้า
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
      if (err instanceof Error) {
        setLoginError(err.message);
      } else {
        setLoginError("เกิดข้อผิดพลาดในการตรวจสอบรหัสผ่าน");
      }
    } finally {
      setLoggingIn(false);
    }
  }

  // ฟังก์ชันออกจากระบบ
  function handleLogout() {
    sessionStorage.removeItem("vendor_auth");
    setIsAuthenticated(false);
  }

  // ดึงข้อมูลออเดอร์ทั้งหมดจาก API GET /api/orders (เฉพาะเมื่อล็อกอินแล้ว)
  useEffect(() => {
    if (!isAuthenticated) return;

    let isCancelled = false;

    async function loadOrders() {
      try {
        const url =
          currentFilter === "all"
            ? "/api/orders"
            : `/api/orders?status=${currentFilter}`;

        const res = await fetch(url);
        if (!res.ok) throw new Error("ไม่สามารถดึงข้อมูลออเดอร์ได้");

        const data = await res.json();
        if (!isCancelled) {
          setOrders(data.orders);
          setCounts(data.counts);
          setLastUpdated(new Date());
          setLoading(false);
        }
      } catch (err) {
        console.error(err);
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadOrders();

    const timer = setInterval(() => {
      if (autoRefresh) {
        loadOrders();
      }
    }, 6000);

    return () => {
      isCancelled = true;
      clearInterval(timer);
    };
  }, [isAuthenticated, currentFilter, autoRefresh, refreshTrigger]);

  // ฟังก์ชันเปลี่ยนสถานะตาม Workflow: Pending -> Preparing -> Ready -> Completed
  async function handleAdvanceStatus(
    orderId: number,
    currentStatus: OrderStatus,
  ) {
    const nextStatus = nextStatusMap[currentStatus];
    if (!nextStatus) return;

    try {
      setUpdatingId(orderId);

      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "เกิดข้อผิดพลาดในการเปลี่ยนสถานะ");
      }

      // สั่งรีเฟรชข้อมูลทันที
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: unknown) {
      await appSwal.fire({
        icon: "error",
        title: "เปลี่ยนสถานะไม่สำเร็จ",
        text:
          err instanceof Error ? err.message : "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  // หากยังไม่ได้เข้าสู่ระบบ ให้แสดงฟอร์มกรอกรหัสผ่าน
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-12">
        <div className="bg-white rounded-3xl border border-stone-200 p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <span className="text-4xl block">🔒</span>
            <span className="text-xs font-bold px-2.5 py-1 bg-red-100 text-red-800 rounded-full inline-block">
              เฉพาะแม่ค้า / ร้านค้า
            </span>
            <h1 className="text-2xl font-black font-bold text-stone-900 mt-2">
              เข้าสู่แดชบอร์ดร้านค้า
            </h1>
            <p className="text-xs text-stone-500">
              กรุณากรอกรหัสผ่านร้านค้าเพื่อจัดการออเดอร์และเปลี่ยนสถานะอาหาร
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="vendorPassword"
                className="block text-xs font-bold text-stone-700"
              >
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
              className="cursor-pointer disabled:cursor-not-allowed w-full py-3.5 px-4 rounded-2xl font-black font-semibold text-white bg-red-800 hover:bg-red-700 transition shadow-md shadow-red-600/30 text-sm disabled:opacity-50"
            >
              {loggingIn ? "กำลังตรวจสอบ..." : "เข้าสู่ระบบร้านค้า"}
            </button>
          </form>

          <div className="text-center pt-2">
            <Link
              href="/"
              className="text-xs font-semibold text-stone-500 hover:text-stone-700"
            >
              ← กลับไปหน้าเลือกเมนูอาหาร
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // หน้าแดชบอร์ดหลักเมื่อล็อกอินผ่านแล้ว
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white rounded-3xl border border-stone-200 p-6 shadow-xs">
        <div>
          <span className="text-xs font-bold px-2.5 py-1 bg-red-100 text-red-800 rounded-full">
            สำหรับร้านค้า / แม่ค้า
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-900 mt-2">
            แดชบอร์ดจัดการออเดอร์
          </h1>
          <p className="text-sm text-stone-500 mt-2">
            ระบบจัดลำดับและเปลี่ยนสถานะอาหารตามขั้นตอน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-stone-600 cursor-pointer bg-stone-50 border border-stone-200 px-3 py-2 rounded-xl">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="cursor-pointer accent-red-700 rounded"
            />
            <span>อัปเดตอัตโนมัติ (6s)</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRefreshTrigger((prev) => prev + 1);
            }}
            className="cursor-pointer px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-sm rounded-xl transition flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            <span>รีเฟรช</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs rounded-xl border border-red-200 transition"
          >
            ออกจากระบบ
          </button>
        </div>
      </div>

      {/* 8. แสดงจำนวนออเดอร์แต่ละสถานะ (Filter Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
        {/* All */}
        <button
          type="button"
          onClick={() => setCurrentFilter("all")}
          className={`cursor-pointer p-4 rounded-2xl border text-left transition-all ${
            currentFilter === "all"
              ? "bg-stone-900 text-white border-stone-900 shadow-md scale-[1.02]"
              : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
          }`}
        >
          <p className="text-xs font-semibold opacity-80">ออเดอร์ทั้งหมด</p>
          <p className="text-2xl sm:text-3xl font-black mt-1">{counts.all}</p>
        </button>

        {/* Pending */}
        <button
          type="button"
          onClick={() => setCurrentFilter("pending")}
          className={`cursor-pointer p-4 rounded-2xl border text-left transition-all ${
            currentFilter === "pending"
              ? "bg-amber-600 text-white border-amber-600 shadow-md scale-[1.02]"
              : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
          }`}
        >
          <p className="text-xs font-semibold opacity-80">1. รอดำเนินการ</p>
          <p
            className={`text-2xl sm:text-3xl font-black mt-1 ${
              currentFilter === "pending" ? "text-white" : "text-amber-600"
            }`}
          >
            {counts.pending}
          </p>
        </button>

        {/* Preparing */}
        <button
          type="button"
          onClick={() => setCurrentFilter("preparing")}
          className={`cursor-pointer p-4 rounded-2xl border text-left transition-all ${
            currentFilter === "preparing"
              ? "bg-blue-600 text-white border-blue-600 shadow-md scale-[1.02]"
              : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
          }`}
        >
          <p className="text-xs font-semibold opacity-80">2. กำลังทำอาหาร</p>
          <p
            className={`text-2xl sm:text-3xl font-black mt-1 ${
              currentFilter === "preparing" ? "text-white" : "text-blue-600"
            }`}
          >
            {counts.preparing}
          </p>
        </button>

        {/* Ready */}
        <button
          type="button"
          onClick={() => setCurrentFilter("ready")}
          className={`cursor-pointer p-4 rounded-2xl border text-left transition-all ${
            currentFilter === "ready"
              ? "bg-emerald-600 text-white border-emerald-600 shadow-md scale-[1.02]"
              : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
          }`}
        >
          <p className="text-xs font-semibold opacity-80">3. พร้อมรับอาหาร</p>
          <p
            className={`text-2xl sm:text-3xl font-black mt-1 ${
              currentFilter === "ready" ? "text-white" : "text-emerald-600"
            }`}
          >
            {counts.ready}
          </p>
        </button>

        {/* Completed */}
        <button
          type="button"
          onClick={() => setCurrentFilter("completed")}
          className={`cursor-pointer p-4 rounded-2xl border text-left transition-all col-span-2 sm:col-span-1 ${
            currentFilter === "completed"
              ? "bg-stone-600 text-white border-stone-600 shadow-md scale-[1.02]"
              : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
          }`}
        >
          <p className="text-xs font-semibold opacity-80">4. ส่งมอบแล้ว</p>
          <p
            className={`text-2xl sm:text-3xl font-black mt-1 ${
              currentFilter === "completed" ? "text-white" : "text-stone-600"
            }`}
          >
            {counts.completed}
          </p>
        </button>
      </div>

      {/* Orders List / Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-stone-900">
            รายการออเดอร์ ({orders.length} รายการ)
            {/* {currentFilter !== "all" && (
              <span className="text-sm font-normal text-stone-500 ml-2">
                · กรองเฉพาะ: {statusLabels[currentFilter as OrderStatus]}
              </span>
            )} */}
          </h2>
          <span className="text-xs text-stone-400">
            อัปเดตล่าสุด: {lastUpdated.toLocaleTimeString("th-TH")}
          </span>
        </div>

        {loading ? (
          <div className="bg-white p-16 rounded-3xl border border-stone-200 text-center space-y-3">
            <div className="w-8 h-8 border-4 border-red-700 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-sm font-semibold text-stone-500">
              กำลังโหลดรายการออเดอร์...
            </p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white p-16 rounded-3xl border border-stone-200 text-center space-y-2 text-stone-400">
            <span className="text-5xl block">📋</span>
            <p className="text-base font-bold text-stone-600">
              ไม่มีออเดอร์ในสถานะนี้
            </p>
            <p className="text-xs">
              เมื่อมีลูกค้าสั่งอาหาร ออเดอร์จะปรากฏขึ้นที่นี่โดยอัตโนมัติ
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {orders.map((order) => {
              const nextStatus = nextStatusMap[order.status];
              const isUpdating = updatingId === order.id;

              return (
                <div
                  key={order.id}
                  className={`bg-white rounded-3xl border p-5 shadow-xs hover:shadow-md flex flex-col justify-between transition-all ${
                    order.status === "ready"
                      ? "border-emerald-300 ring-2 ring-emerald-100"
                      : order.status === "preparing"
                        ? "border-blue-200 hover:border-blue-300"
                        : "border-stone-200 hover:border-red-300"
                  }`}
                >
                  <Link
                    href={`/vendor/${order.id}`}
                    className="block space-y-4 group"
                  >
                    {/* Card Header: Order ID & Status Badge */}
                    <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xl font-black text-stone-900 group-hover:text-red-800 transition-colors">
                            #{order.id}
                          </span>
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                              statusBadgeClasses[order.status]
                            }`}
                          >
                            {statusLabels[order.status]}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-stone-700 mt-1">
                          👤 {order.customerName}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-stone-400 block">
                          {order.createTime
                            ? new Date(order.createTime).toLocaleTimeString(
                                "th-TH",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )
                            : "-"}
                        </span>
                      </div>
                    </div>

                    {/* Items List */}
                    <div className="space-y-1.5 text-xs">
                      <p className="font-bold text-stone-500 uppercase tracking-wider text-[10px]">
                        รายการอาหาร:
                      </p>
                      <ul className="divide-y divide-stone-100 bg-stone-50 p-3 rounded-2xl space-y-1">
                        {order.items.map((item) => (
                          <li
                            key={item.id}
                            className="pt-1 first:pt-0 flex items-center justify-between font-medium text-stone-800"
                          >
                            <span>
                              {item.name}{" "}
                              <strong className="text-red-700">
                                ×{item.quantity}
                              </strong>
                            </span>
                            <span className="font-semibold text-stone-600">
                              {formatMoney(item.subtotal)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Total Price */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-bold text-stone-500">
                        ยอดรวมทั้งสิ้น
                      </span>
                      <span className="text-lg font-black text-stone-900">
                        {formatMoney(order.total)}
                      </span>
                    </div>
                  </Link>

                  {/* Workflow Action Button (Pending -> Preparing -> Ready -> Completed) */}
                  <div className="pt-4 mt-3 border-t border-stone-100">
                    {nextStatus ? (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() =>
                          handleAdvanceStatus(order.id, order.status)
                        }
                        className={`cursor-pointer disabled:cursor-not-allowed w-full py-3 px-4 rounded-xl font-black font-bold text-sm text-white transition shadow-sm active:scale-98 flex items-center justify-center gap-2 ${
                          order.status === "pending"
                            ? "bg-blue-600 hover:bg-blue-700"
                            : order.status === "preparing"
                              ? "bg-emerald-600 hover:bg-emerald-700"
                              : "bg-stone-800 hover:bg-stone-900"
                        } disabled:opacity-50`}
                      >
                        {isUpdating ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>กำลังเปลี่ยนสถานะ...</span>
                          </>
                        ) : (
                          <span>{nextActionLabels[order.status]}</span>
                        )}
                      </button>
                    ) : (
                      <div className="w-full py-2.5 bg-stone-100 text-stone-500 text-xs font-bold text-center rounded-xl">
                        ✓ ออเดอร์นี้เสร็จสิ้นสมบูรณ์แล้ว
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
