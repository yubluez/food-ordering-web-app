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
