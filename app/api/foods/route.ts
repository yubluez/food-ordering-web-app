import prisma from "@/lib/prisma";

// Handle การดึงรายการอาหารทั้งหมด (GET -> Read) ตามที่อาจารย์สอน
export async function GET(request: Request) {
  const url = new URL(request.url);
  const categoryId = url.searchParams.get("categoryId");

  try {
    const where = categoryId ? { category_id: Number(categoryId) } : undefined;

    const foods = await prisma.food_019_tb.findMany({
      where,
      orderBy: { id: "asc" },
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
    });

    // แปลง Decimal เป็น number เพื่อให้ serialize เป็น JSON ได้สะดวก
    const formattedFoods = foods.map((food) => ({
      id: food.id,
      name: food.name,
      price: Number(food.price),
      imageUrl: food.image_url,
      categoryId: food.category_id,
      categoryName: food.category?.name ?? "ทั่วไป",
    }));

    return Response.json(formattedFoods, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch foods: ", error);
    return Response.json(
      { message: `เกิดข้อผิดพลาดในการดึงข้อมูลเมนูอาหาร: ${error}` },
      { status: 500 }
    );
  }
}
