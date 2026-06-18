import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import path from "path";

const DB_PATH = path.resolve(process.cwd(), "prisma", "dev.db");

const adapter = new PrismaLibSql({
  url: `file:${DB_PATH}`,
});

type PC = InstanceType<typeof PrismaClient>;
const globalForPrisma = globalThis as unknown as { prisma: PC | undefined };

export const prisma: PC =
  globalForPrisma.prisma ??
  (new PrismaClient({
    adapter,
  } as ConstructorParameters<typeof PrismaClient>[0]) as PC);

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
