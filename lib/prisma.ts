// ตัวกลางระหว่าง Next.js กับ MySQL ผ่าน Prisma ตามที่อาจารย์สอน
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/app/generated/prisma/client";

function createPrismaClient() {
  const host = process.env.DATABASE_HOST || "82.25.121.181";
  const port = Number(process.env.DATABASE_PORT || 3306);
  const user = process.env.DATABASE_USERNAME || "u231198616_sau_user";
  const password = process.env.DATABASE_PASSWORD || "S@u987654321";
  const database = process.env.DATABASE_NAME || "u231198616_sau_db";

  const adapter = new PrismaMariaDb({
    host,
    port,
    user,
    password,
    database,
    connectionLimit: 10,
    connectTimeout: 15000,
  });

  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
};

const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
