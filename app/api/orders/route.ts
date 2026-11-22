import prisma from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";
import { statuses, type OrderStatus } from "@/lib/orders";

// Handle การดึงรายการออเดอร์ทั้งหมด (GET -> Read) สำหรับ Vendor Dashboard
export async function GET(request: Request) {
  const url = new URL(request.url);
  const statusParam = url.searchParams.get("status") as OrderStatus | null;

  try {
    const where = statusParam && statuses.includes(statusParam)
      ? { status: statusParam }
      : undefined;

    const [orders, statusCounts] = await Promise.all([
      prisma.order_019_tb.findMany({
        where,
        orderBy: { id: "desc" },
        include: {
          items: {
            orderBy: { id: "asc" },
          },
        },
      }),
      prisma.order_019_tb.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
    ]);

    // สร้าง Map นับจำนวนออเดอร์ในแต่ละสถานะ
    const counts: Record<string, number> = {
      all: 0,
      pending: 0,
      preparing: 0,
      ready: 0,
      completed: 0,
    };

    let totalCount = 0;
    for (const item of statusCounts) {
      counts[item.status] = item._count._all;
      totalCount += item._count._all;
    }
    counts.all = totalCount;

    const formattedOrders = orders.map((order) => ({
      id: order.id,
      customerName: order.customer_name,
      total: Number(order.total),
      status: order.status,
      createTime: order.create_time,
      items: order.items.map((item) => ({
        id: item.id,
        name: item.name,
        foodId: item.food_id,
        quantity: item.quantity,
        unitPrice: Number(item.unit_price),
        subtotal: Number(item.unit_price) * item.quantity,
      })),
    }));

    return Response.json({ orders: formattedOrders, counts }, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch orders: ", error);
    return Response.json(
      { message: "เกิดข้อผิดพลาดในการดึงรายการคำสั่งซื้อ" },
      { status: 500 }
    );
  }
}

// Handle การสร้างออเดอร์ใหม่ (POST -> Create) จาก Customer App
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { customerName, items } = body;

    // ตรวจสอบชื่อลูกค้า
    if (!customerName || typeof customerName !== "string" || !customerName.trim()) {
      return Response.json(
        { message: "กรุณาระบุชื่อลูกค้าสำหรับรับอาหาร" },
        { status: 400 }
      );
    }

    // ตรวจสอบรายการอาหาร
    if (!Array.isArray(items) || items.length === 0) {
      return Response.json(
        { message: "กรุณาเลือกรายการอาหารในตะกร้าอย่างน้อย 1 รายการ" },
        { status: 400 }
      );
    }

    const foodIds = items.map((i: { foodId: number }) => Number(i.foodId));
    const foodRecords = await prisma.food_019_tb.findMany({
      where: { id: { in: foodIds } },
    });

    if (foodRecords.length !== foodIds.length) {
      return Response.json(
        { message: "พบรายการอาหารที่ไม่ถูกต้องในตะกร้า" },
        { status: 400 }
      );
    }

    const foodMap = new Map(foodRecords.map((f) => [f.id, f]));
    const now = new Date();

    let grandTotal = new Prisma.Decimal(0);
    const orderItemsData = items.map((item: { foodId: number; quantity: number }) => {
      const food = foodMap.get(Number(item.foodId))!;
      const qty = Math.max(1, Math.min(99, Number(item.quantity) || 1));
      const lineTotal = food.price.times(qty);
      grandTotal = grandTotal.plus(lineTotal);

      return {
        food_id: food.id,
        name: food.name,
        quantity: qty,
        unit_price: food.price,
        create_time: now,
      };
    });

    // บันทึกลงฐานข้อมูลใน Transaction
    const newOrder = await prisma.order_019_tb.create({
      data: {
        customer_name: customerName.trim(),
        total: grandTotal,
        status: "pending",
        create_time: now,
        items: {
          createMany: {
            data: orderItemsData,
          },
        },
      },
      include: {
        items: true,
      },
    });

    return Response.json(
      {
        message: "สั่งอาหารเรียบร้อยแล้ว",
        orderId: newOrder.id,
        customerName: newOrder.customer_name,
        total: Number(newOrder.total),
        status: newOrder.status,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create order: ", error);
    return Response.json(
      { message: "เกิดข้อผิดพลาดในการบันทึกคำสั่งซื้อ" },
      { status: 500 }
    );
  }
}
