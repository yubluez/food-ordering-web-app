"use client";

import Link from "next/link";
import { useState, useEffect, use } from "react";
import { formatMoney, statuses, statusLabels, type OrderStatus } from "@/lib/orders";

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
  pending: "ร้านค้าได้รับออเดอร์แล้ว กำลังรอคิวปรุงอาหาร",
  preparing: "แม่ค้ากำลังปรุงอาหารเมนูของคุณอย่างพิถีพิถัน",
  ready: "อาหารทำเสร็จเรียบร้อยแล้ว กรุณาติดต่อรับอาหารที่หน้าร้าน!",
  completed: "ส่งมอบอาหารเรียบร้อยแล้ว ขอบคุณที่อุดหนุนครับ/ค่ะ",
};

export default function OrderTrackPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // ดึงข้อมูลสถานะออเดอร์จาก API GET /api/orders/[id]
  useEffect(() => {
    let isCancelled = false;
    let isCompleted = false;

    async function loadOrderStatus() {
      try {
        const res = await fetch(`/api/orders/${id}`);
        if (!res.ok) {
          if (res.status === 404) throw new Error("ไม่พบหมายเลขออเดอร์นี้ในระบบ");
          throw new Error("ไม่สามารถดึงข้อมูลสถานะออเดอร์ได้");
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
          if (err instanceof Error) {
            setError(err.message);
          } else {
            setError("เกิดข้อผิดพลาดในการโหลดข้อมูล");
          }
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadOrderStatus();

    const interval = setInterval(() => {
      if (!isCompleted) {
        loadOrderStatus();
      }
    }, 5000);

    return () => {
      isCancelled = true;
      clearInterval(interval);
    };
  }, [id, refreshKey]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-stone-600">
        <div className="w-10 h-10 border-4 border-red-700 border-t-transparent rounded-full animate-spin"></div>
        <p className="font-semibold text-base">กำลังตรวจสอบสถานะออเดอร์ #{id}...</p>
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
            onClick={() => {
              setLoading(true);
              setRefreshKey((k) => k + 1);
            }}
            className="cursor-pointer py-2.5 px-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition"
          >
            ลองตรวจสอบอีกครั้ง
          </button>
          <Link href="/track" className="py-2 text-sm text-stone-600 hover:underline">
            ← ค้นหาหมายเลขออเดอร์อื่น
          </Link>
        </div>
      </div>
    );
  }

  const currentStepIndex = statuses.indexOf(order.status);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Top Banner Card */}
      <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-stone-100 pb-5">
          <div>
            <span className="text-xs font-bold px-2.5 py-1 bg-red-100 text-red-800 rounded-full">
              ติดตามออเดอร์ออนไลน์
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-stone-900 mt-2">
              ออเดอร์ #{order.id}
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              ชื่อสำหรับรับอาหาร: <strong className="text-stone-800">{order.customerName}</strong>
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

        {/* Special Notification when Ready or Completed */}
        {order.status === "ready" && (
          <div className="bg-emerald-50 border-2 border-emerald-400 text-emerald-900 p-4 rounded-2xl flex items-center gap-3 animate-pulse">
            <span className="text-3xl">🔔</span>
            <div>
              <p className="font-extrabold text-base">อาหารของคุณพร้อมรับแล้ว!</p>
              <p className="text-xs text-emerald-800">กรุณาแจ้งหมายเลขออเดอร์ #{order.id} ที่เคาน์เตอร์เพื่อรับอาหารได้เลยครับ</p>
            </div>
          </div>
        )}

        {order.status === "completed" && (
          <div className="bg-stone-100 border border-stone-300 text-stone-800 p-4 rounded-2xl flex items-center gap-3">
            <span className="text-3xl">✅</span>
            <div>
              <p className="font-extrabold text-base">ส่งมอบอาหารเรียบร้อยแล้ว</p>
              <p className="text-xs text-stone-600">ขอบคุณที่ใช้บริการครัวตามสั่ง หวังว่าจะได้ให้บริการท่านอีกครั้งครับ!</p>
            </div>
          </div>
        )}

        {/* 4-Step Visual Workflow Progress Bar (Pending -> Preparing -> Ready -> Completed) */}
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
          <h3 className="font-extrabold text-sm text-stone-800">รายการอาหารที่สั่ง</h3>
          <div className="divide-y divide-stone-100 text-sm">
            {order.items.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-stone-900">{item.name}</p>
                  <p className="text-xs text-stone-500">
                    {formatMoney(item.unitPrice)} × {item.quantity} จาน
                  </p>
                </div>
                <span className="font-bold text-stone-800">{formatMoney(item.subtotal)}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-stone-200 flex items-center justify-between">
            <span className="font-extrabold text-base text-stone-900">ยอดรวมทั้งสิ้น</span>
            <span className="text-xl font-black text-red-800">{formatMoney(order.total)}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRefreshKey((k) => k + 1);
            }}
            className="cursor-pointer flex-1 py-3 px-4 rounded-xl border border-stone-300 font-bold text-stone-700 hover:bg-stone-100 transition text-sm flex items-center justify-center gap-2"
          >
            <span>🔄</span>
            <span>รีเฟรชสถานะ</span>
          </button>
          <Link
            href="/"
            className="flex-1 py-3 px-4 rounded-xl bg-red-800 hover:bg-red-700 text-white font-bold transition text-sm text-center shadow-xs"
          >
            สั่งอาหารเพิ่ม
          </Link>
        </div>
      </div>
    </div>
  );
}
