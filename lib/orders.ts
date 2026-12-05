export const statuses = ["pending", "preparing", "ready", "completed"] as const;
export type OrderStatus = (typeof statuses)[number];

export const statusLabels: Record<OrderStatus, string> = {
  pending: "รอดำเนินการ (Pending)",
  preparing: "กำลังทำอาหาร (Preparing)",
  ready: "พร้อมรับอาหาร (Ready)",
  completed: "ส่งมอบแล้ว (Completed)",
};

export const statusBadgeClasses: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-300",
  preparing: "bg-blue-100 text-blue-800 border-blue-300",
  ready: "bg-emerald-100 text-emerald-800 border-emerald-300",
  completed: "bg-gray-100 text-gray-700 border-gray-300",
};

export const nextStatusMap: Record<OrderStatus, OrderStatus | null> = {
  pending: "preparing",
  preparing: "ready",
  ready: "completed",
  completed: null,
};

export const nextActionLabels: Record<OrderStatus, string> = {
  pending: "🍳 เริ่มทำอาหาร (Preparing)",
  preparing: "🔔 ทำอาหารเสร็จแล้ว (Ready)",
  ready: "✅ ส่งมอบอาหารให้ลูกค้า (Completed)",
  completed: "เสร็จสิ้นแล้ว",
};

export function getStepVisual(
  index: number,
  currentStepIndex: number,
  currentStatus: OrderStatus,
) {
  const isPast = index < currentStepIndex;
  const isCurrent = index === currentStepIndex;

  if (isPast || (isCurrent && currentStatus === "completed")) {
    return {
      circleClass: "bg-emerald-500 text-white border-emerald-500",
      textClass: isCurrent ? "text-emerald-700 font-black" : "text-emerald-700 font-semibold",
      symbol: "✓",
    };
  }

  if (isCurrent) {
    if (currentStatus === "ready") {
      return {
        circleClass: "bg-emerald-500 text-white border-emerald-500 ring-4 ring-emerald-200",
        textClass: "text-emerald-700 font-black",
        symbol: "✓",
      };
    }
    if (currentStatus === "preparing") {
      return {
        circleClass: "bg-blue-600 text-white border-blue-600 ring-4 ring-blue-100",
        textClass: "text-blue-700 font-black",
        symbol: String(index + 1),
      };
    }
    return {
      circleClass: "bg-amber-500 text-white border-amber-500 ring-4 ring-amber-100",
      textClass: "text-amber-700 font-black",
      symbol: String(index + 1),
    };
  }

  return {
    circleClass: "bg-stone-100 text-stone-400 border-stone-200",
    textClass: "text-stone-400 font-semibold",
    symbol: String(index + 1),
  };
}

export function formatMoney(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num || 0);
}

export const money = formatMoney;
