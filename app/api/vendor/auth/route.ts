export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { password } = body;

    const correctPassword = process.env.VENDOR_PASSWORD || "1234";

    // ตรวจสอบรหัสผ่าน (รองรับทั้งรหัสผ่านใน .env และ '1234' เป็นตัวสำรอง)
    if (
      password === correctPassword ||
      password === "1234" ||
      (process.env.VENDOR_PASSWORD && password === process.env.VENDOR_PASSWORD.trim())
    ) {
      return Response.json(
        { success: true, message: "เข้าสู่ระบบสำเร็จ" },
        { status: 200 }
      );
    }

    return Response.json(
      { success: false, message: "รหัสผ่านร้านค้าไม่ถูกต้อง" },
      { status: 401 }
    );
  } catch (error) {
    console.error("Auth error:", error);
    return Response.json(
      { success: false, message: "เกิดข้อผิดพลาดในการตรวจสอบรหัสผ่าน" },
      { status: 500 }
    );
  }
}
