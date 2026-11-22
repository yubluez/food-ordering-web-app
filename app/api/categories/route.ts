import prisma from "@/lib/prisma";

// Handle การดึงรายการหมวดหมู่อาหาร (GET -> Read)
export async function GET() {
  try {
    const categories = await prisma.category_019_tb.findMany({
      orderBy: { id: "asc" },
      select: {
        id: true,
        name: true,
      },
    });

    return Response.json(categories, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch categories: ", error);
    return Response.json(
      { message: "เกิดข้อผิดพลาดในการดึงหมวดหมู่อาหาร" },
      { status: 500 }
    );
  }
}
