# ครัวตามสั่ง

เว็บสั่งอาหารสำหรับลูกค้า และแดชบอร์ดร้านค้าบน Next.js และ Prisma 7 ใช้ตาราง MySQL ที่ลงท้ายด้วย `_019_tb`.

## รันบนเครื่อง

1. รัน `npm ci` แล้วเพิ่ม `DATABASE_URL` และ `VENDOR_PASSWORD` ในไฟล์ `.env` ที่โฟลเดอร์โปรเจกต์ ใช้ URL ของ MySQL ที่กำหนดไว้ และตั้งรหัสผ่านร้านค้าแบบสุ่มที่เดายาก
2. รัน `npx prisma generate` และ `npm run dev` จากนั้นเปิด [หน้าเมนู](http://localhost:3000) หรือ [แดชบอร์ดร้านค้า](http://localhost:3000/vendor)
3. เพิ่มหมวดหมู่และเมนูผ่าน MySQL ตามเดิม ฟิลด์ `image_url` รองรับ URL รูป `https://…` หรือพาธรูปที่อยู่ใน `public` เช่น `/food.jpg`

แดชบอร์ดแสดงออเดอร์ตามเลขคิวและเปลี่ยนสถานะทีละขั้นจาก pending → preparing → ready → completed. ลูกค้าติดตามได้จากลิงก์ที่ได้รับหลังสั่งซื้อ โดยใช้ค่ารหัสสุ่มในคอลัมน์ `order_019_tb.name`.

## Deploy บน Vercel

นำเข้าโปรเจกต์เป็น Next.js และตั้ง `DATABASE_URL` กับ `VENDOR_PASSWORD` ใน Settings → Environment Variables สำหรับ Production. คำสั่ง `npm run build` สร้าง Prisma Client ให้โดยอัตโนมัติ. เซิร์ฟเวอร์ MySQL ต้องอนุญาตการเชื่อมต่อจาก deployment. หลัง deploy เปิดหน้าเมนูและทดสอบสั่งอาหารหนึ่งครั้ง จากนั้นเปิด `/vendor` เพื่อทดสอบเปลี่ยนสถานะจากอีกเบราว์เซอร์.
