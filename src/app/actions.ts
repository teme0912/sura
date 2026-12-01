"use server";

import { randomBytes } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/store-settings";

type OrderLineInput = { productId: string; quantity: number };
type CreateOrderInput = {
  customer: string;
  email?: string;
  phone?: string;
  address: string;
  items: OrderLineInput[];
};

type CreateOrderResult =
  | { success: true; orderId: string; accessToken: string }
  | { success: false; error: string };

class OrderValidationError extends Error {}

function isOrderInput(value: unknown): value is CreateOrderInput {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  if (
    typeof input.customer !== "string" ||
    (input.email !== undefined && typeof input.email !== "string") ||
    typeof input.address !== "string" ||
    (input.phone !== undefined && typeof input.phone !== "string") ||
    !Array.isArray(input.items) ||
    input.items.length < 1 ||
    input.items.length > 50
  ) return false;

  return input.items.every((item) =>
    Boolean(item) &&
    typeof item === "object" &&
    typeof item.productId === "string" &&
    item.productId.length > 0 &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    item.quantity <= 100,
  );
}

export async function createOrder(rawInput: unknown): Promise<CreateOrderResult> {
  if (!isOrderInput(rawInput)) {
    return { success: false, error: "Please provide your details and at least one valid product." };
  }

  const customer = rawInput.customer.trim();
  const email = rawInput.email?.trim().toLowerCase() || null;
  const address = rawInput.address.trim();
  const phone = rawInput.phone?.trim() || null;

  if (
    customer.length < 2 ||
    customer.length > 100 ||
    (email !== null && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) ||
    address.length < 5 ||
    address.length > 500 ||
    (phone !== null && phone.length > 30)
  ) {
    return { success: false, error: "Please check your name, phone number, and delivery address." };
  }

  const quantities = new Map<string, number>();
  for (const item of rawInput.items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }
  if ([...quantities.values()].some((quantity) => quantity > 100)) {
    return { success: false, error: "The requested quantity is too large." };
  }

  try {
    const settings = await getStoreSettings();
    const accessToken = randomBytes(32).toString("base64url");
    const order = await prisma.$transaction(async (transaction) => {
      const products = await transaction.product.findMany({
        where: { id: { in: [...quantities.keys()] }, isActive: true },
        select: { id: true, price: true, stock: true, isActive: true },
      });
      if (products.length !== quantities.size) {
        throw new OrderValidationError("One or more products are no longer available.");
      }

      const productById = new Map(products.map((product) => [product.id, product]));
      let total = new Prisma.Decimal(0);
      const items = [...quantities.entries()].map(([productId, quantity]) => {
        const product = productById.get(productId);
        if (!product) throw new OrderValidationError("One or more products are no longer available.");
        if (!product.isActive || product.stock < quantity) {
          throw new OrderValidationError("A product does not have enough stock. Please update your cart.");
        }
        total = total.plus(product.price.mul(quantity));
        return { productId, quantity, price: product.price };
      });

      for (const { productId, quantity } of items) {
        const stockUpdate = await transaction.product.updateMany({
          where: { id: productId, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (stockUpdate.count !== 1) {
          throw new OrderValidationError("A product does not have enough stock. Please update your cart.");
        }
      }

      const order = await transaction.order.create({
        data: {
          customer,
          email,
          phone,
          address,
          total,
          currency: settings.currency,
          accessToken,
          status: "PENDING",
          items: { create: items },
        },
        select: { id: true, accessToken: true },
      });
      await transaction.orderActivity.create({
        data: {
          orderId: order.id,
          orderReference: order.id.slice(-8).toUpperCase(),
          customer,
          action: "ORDER_PLACED",
          status: "PENDING",
        },
      });
      return order;
    });

    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/offers");
    revalidatePath("/admin");
    return { success: true, orderId: order.id, accessToken: order.accessToken };
  } catch (error) {
    if (error instanceof OrderValidationError) {
      return { success: false, error: error.message };
    }
    console.error("Biruk Mart could not save the order to Neon.", error);
    return { success: false, error: "We could not submit your order right now. Your cart is saved; please try again." };
  }
}

export async function lookupOrderStatus(rawOrderNumber: unknown) {
  if (typeof rawOrderNumber !== "string") {
    return { success: false as const, error: "Enter the 8-character order number from your order page." };
  }

  const orderNumber = rawOrderNumber.trim().replace(/^#/, "").toUpperCase();
  if (!/^[A-Z0-9]{8}$/.test(orderNumber)) {
    return { success: false as const, error: "Enter the last 8 characters of your order number." };
  }

  try {
    const orders = await prisma.order.findMany({
      where: { id: { endsWith: orderNumber.toLowerCase() } },
      select: { id: true, status: true, paymentStatus: true, updatedAt: true },
      take: 2,
    });
    if (orders.length !== 1) {
      return { success: false as const, error: "We couldn't find that order. Check the number and try again." };
    }

    const order = orders[0];
    const activities = await prisma.orderActivity.findMany({
      where: { orderId: order.id },
      select: { action: true, message: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    const updatedAt = activities[0]?.createdAt ?? order.updatedAt;

    return {
      success: true as const,
      orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      updatedAt: updatedAt.toISOString(),
      activities: activities.reverse().map((activity) => ({
        action: activity.action,
        message: activity.message,
        createdAt: activity.createdAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error("Biruk Mart could not look up an order.", error);
    return { success: false as const, error: "We couldn't check your order right now. Please try again." };
  }
}
