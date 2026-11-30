import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma, retryDatabaseRead } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/store-settings";
import { getUtcDayRange } from "@/lib/order-activity";
import { AdminDashboard } from "./admin-dashboard";

export const metadata: Metadata = {
  title: "Store administration | Biruk Mart",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function AdminPage() {
  await connection();
  await requireAdmin();
  const { start, end } = getUtcDayRange();

  const [products, categories, orders, activity, pendingCount, receiptCount, activeProductCount, orderCount, settings] =
    await retryDatabaseRead(() => Promise.all([
      prisma.product.findMany({
        select: { id: true, name: true, description: true, price: true, stock: true, imageUrl: true, isActive: true, categoryId: true, category: { select: { name: true } } },
        orderBy: [{ isActive: "desc" }, { name: "asc" }],
      }),
      prisma.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
      prisma.order.findMany({
        select: {
          id: true,
          customer: true,
          phone: true,
          address: true,
          total: true,
          currency: true,
          status: true,
          paymentStatus: true,
          paymentProvider: true,
          receiptFileName: true,
          createdAt: true,
          items: { select: { quantity: true, price: true, product: { select: { name: true } } } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.orderActivity.findMany({
        where: { createdAt: { gte: start, lt: end } },
        select: {
          id: true,
          orderId: true,
          orderReference: true,
          customer: true,
          action: true,
          status: true,
          message: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { paymentStatus: "RECEIPT_SUBMITTED" } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.count(),
      getStoreSettings(),
    ]));

  return (
    <AdminDashboard
      products={products.map((product) => ({
        ...product,
        price: Number(product.price),
      }))}
      categories={categories}
      orders={orders.map((order) => ({
        ...order,
        total: Number(order.total),
        createdAt: order.createdAt.toISOString(),
        items: order.items.map((item) => ({
          ...item,
          price: Number(item.price),
        })),
      }))}
      activity={activity.map((entry) => ({
        ...entry,
        createdAt: entry.createdAt.toISOString(),
      }))}
      stats={{ pendingCount, receiptCount, activeProductCount, orderCount }}
      settings={settings}
    />
  );
}
