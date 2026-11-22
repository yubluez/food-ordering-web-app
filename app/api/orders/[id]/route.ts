import prisma from "@/lib/prisma";
import { statuses, nextStatusMap, type OrderStatus } from "@/lib/orders";

// Handle การดึงข้อมูลออเดอร์ตาม ID (GET -> Read) สำหรับติดตามสถานะ
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const orderId = Number(id);

  if (!orderId || isNaN(orderId)) {
    return Response.json({ message: "หมายเลขออเดอร์ไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    const order = await prisma.order_019_tb.findUnique({
      where: { id: orderId },
      include: {
        items: {
          orderBy: { id: "asc" },
        },
      },
    });

    if (!order) {
      return Response.json({ message: "ไม่พบข้อมูลออเดอร์นี้" }, { status: 404 });
    }

    const formattedOrder = {
      id: order.id,
      customerName: order.customer_name,
      total: Number(order.total),
      status: order.status,
      createTime: order.create_time,
      items: order.items.map((item) => ({
        id: item.id,
        foodId: item.food_id,
        name: item.name,
        quantity: item.quantity,
        unitPrice: Number(item.unit_price),
        subtotal: Number(item.unit_price) * item.quantity,
      })),
    };

    return Response.json(formattedOrder, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch order: ", error);
    return Response.json(
      { message: "เกิดข้อผิดพลาดในการดึงข้อมูลออเดอร์" },
      { status: 500 }
    );
  }
}

// Handle การเปลี่ยนสถานะออเดอร์ (PUT -> Update) ตาม Workflow:
// Pending -> Preparing -> Ready -> Completed
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const orderId = Number(id);

  if (!orderId || isNaN(orderId)) {
    return Response.json({ message: "หมายเลขออเดอร์ไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const newStatus = body.status as OrderStatus;

    if (!newStatus || !statuses.includes(newStatus)) {
      return Response.json({ message: "สถานะใหม่ไม่ถูกต้อง" }, { status: 400 });
    }

    // ดึงสถานะปัจจุบันมาตรวจสอบ Workflow
    const currentOrder = await prisma.order_019_tb.findUnique({
      where: { id: orderId },
      select: { id: true, status: true },
    });

    if (!currentOrder) {
      return Response.json({ message: "ไม่พบข้อมูลออเดอร์" }, { status: 404 });
    }

    const allowedNextStatus = nextStatusMap[currentOrder.status];

    // ข้อกำหนดตามโจทย์ PDF: "การเปลี่ยนสถานะต้องเป็นไปตามลำดับ ห้ามข้ามขั้นตอนหรือย้อนสถานะ"
    if (newStatus !== allowedNextStatus) {
      return Response.json(
        {
          message: `ไม่สามารถเปลี่ยนสถานะจาก ${currentOrder.status} ไปเป็น ${newStatus} ได้ (สถานะถัดไปที่อนุญาตคือ: ${allowedNextStatus ?? "ไม่มี"})`,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.order_019_tb.update({
      where: { id: orderId },
      data: { status: newStatus },
      include: { items: true },
    });

    return Response.json(
      {
        message: `เปลี่ยนสถานะเป็น ${newStatus} สำเร็จ`,
        order: {
          id: updated.id,
          customerName: updated.customer_name,
          total: Number(updated.total),
          status: updated.status,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to update order status: ", error);
    return Response.json(
      { message: "เกิดข้อผิดพลาดในการอัปเดตสถานะออเดอร์" },
      { status: 500 }
    );
  }
}
