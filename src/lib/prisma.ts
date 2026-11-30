import { Prisma, PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const cachedPrisma = globalForPrisma.prisma;

export const prisma =
  cachedPrisma && typeof cachedPrisma.orderActivity !== "undefined"
    ? cachedPrisma
    : new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export async function retryDatabaseRead<T>(read: () => Promise<T>): Promise<T> {
  const retryDelays = [1000, 3000];

  for (let attempt = 0; ; attempt++) {
    try {
      return await read();
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        !["P1001", "P1017"].includes(error.code) ||
        attempt >= retryDelays.length
      ) {
        throw error;
      }
      await prisma.$disconnect();
      await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
    }
  }
}
