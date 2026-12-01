"use server";

import { put } from "@vercel/blob";
import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { SUPPORTED_CURRENCIES } from "@/lib/money";
import { getUtcDayRange } from "@/lib/order-activity";

export type ActionResult = { success: true; message: string; url?: string } | { success: false; error: string };

function formText(formData: FormData, key: string, maxLength: number) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function isValidProductImageUrl(value: string) {
  if (!value) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

async function adminCheck(): Promise<ActionResult | null> {
  return await isAdminAuthenticated() ? null : { success: false, error: "Please sign in as an administrator." };
}

export async function saveProduct(formData: FormData): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  const id = formText(formData, "id", 100);
  const name = formText(formData, "name", 120);
  const description = formText(formData, "description", 1000);
  const categoryId = formText(formData, "categoryId", 100);
  const imageUrl = formText(formData, "imageUrl", 1000);
  const price = Number(formData.get("price"));
  const stock = Number(formData.get("stock"));

  if (name.length < 2 || !categoryId || !Number.isFinite(price) || price < 0 || price > 10000000 ||
    !Number.isInteger(stock) || stock < 0 || stock > 1000000 || !isValidProductImageUrl(imageUrl)) {
    return { success: false, error: "Check the product name, category, price, stock and secure image URL." };
  }

  try {
    const categoryExists = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
    if (!categoryExists) return { success: false, error: "Choose an existing product category." };

    if (id) {
      await prisma.product.update({
        where: { id },
        data: {
          name,
          description: description || null,
          categoryId,
          price: new Prisma.Decimal(price.toFixed(2)),
          stock,
          imageUrl: imageUrl || null,
        },
      });
    } else {
      await prisma.product.create({
        data: {
          name,
          description: description || null,
          categoryId,
          price: new Prisma.Decimal(price.toFixed(2)),
          stock,
          imageUrl: imageUrl || null,
        },
      });
    }

    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/offers");
    revalidatePath("/admin");
    return { success: true, message: id ? "Product updated." : "Product added to the catalog." };
  } catch (error) {
    console.error("Biruk Mart could not save the product.", error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, error: "A product with that name already exists in this category." };
    }
    return { success: false, error: "The product could not be saved. Please try again." };
  }
}

export async function archiveProduct(productId: string): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  try {
    await prisma.product.update({ where: { id: productId }, data: { isActive: false } });
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/offers");
    revalidatePath("/admin");
    return { success: true, message: "Product removed from the storefront. Order history is preserved." };
  } catch (error) {
    console.error("Biruk Mart could not archive the product.", error);
    return { success: false, error: "The product could not be removed." };
  }
}

export async function restoreProduct(productId: string): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  try {
    await prisma.product.update({ where: { id: productId }, data: { isActive: true } });
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/offers");
    revalidatePath("/admin");
    return { success: true, message: "Product is visible in the storefront again." };
  } catch (error) {
    console.error("Biruk Mart could not restore the product.", error);
    return { success: false, error: "The product could not be restored." };
  }
}

export async function saveCategory(formData: FormData): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  const name = formText(formData, "name", 80);
  if (name.length < 2) return { success: false, error: "Enter a category name with at least two characters." };
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (!slug) return { success: false, error: "Use letters or numbers in the category name." };

  try {
    await prisma.category.create({ data: { name, slug } });
    revalidatePath("/");
    revalidatePath("/admin");
    return { success: true, message: "Category added." };
  } catch (error) {
    console.error("Biruk Mart could not save the category.", error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, error: "That category name already exists." };
    }
    return { success: false, error: "The category could not be saved." };
  }
}

export async function saveStoreSettings(formData: FormData): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  const currency = formText(formData, "currency", 3);
  const bankName = formText(formData, "bankName", 100);
  const accountHolder = formText(formData, "accountHolder", 120);
  const accountNumber = formText(formData, "accountNumber", 40);
  const telebirrNumber = formText(formData, "telebirrNumber", 20);
  const transferInstructions = formText(formData, "transferInstructions", 500);
  const deliveryThreshold = Number(formData.get("deliveryThreshold"));

  if (!SUPPORTED_CURRENCIES.includes(currency as (typeof SUPPORTED_CURRENCIES)[number]) ||
    !Number.isFinite(deliveryThreshold) || deliveryThreshold < 0 || deliveryThreshold > 10000000 ||
    !/^[\d\s-]{6,40}$/.test(accountNumber) ||
    (telebirrNumber && !/^[+\d\s-]{7,20}$/.test(telebirrNumber))) {
    return { success: false, error: "Check the currency, delivery threshold and payment account numbers." };
  }

  try {
    await prisma.storeSettings.upsert({
      where: { id: "store" },
      create: {
        id: "store",
        currency,
        deliveryThreshold: new Prisma.Decimal(deliveryThreshold.toFixed(2)),
        bankName: bankName || null,
        accountHolder: accountHolder || null,
        accountNumber: accountNumber.replace(/\s+/g, ""),
        telebirrNumber: telebirrNumber.replace(/\s+/g, "") || null,
        transferInstructions: transferInstructions || null,
      },
      update: {
        currency,
        deliveryThreshold: new Prisma.Decimal(deliveryThreshold.toFixed(2)),
        bankName: bankName || null,
        accountHolder: accountHolder || null,
        accountNumber: accountNumber.replace(/\s+/g, ""),
        telebirrNumber: telebirrNumber.replace(/\s+/g, "") || null,
        transferInstructions: transferInstructions || null,
      },
    });
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/offers");
    revalidatePath("/admin");
    return { success: true, message: "Payment and delivery settings saved." };
  } catch (error) {
    console.error("Biruk Mart could not save payment settings.", error);
    return { success: false, error: "Payment settings could not be saved." };
  }
}

export async function uploadProductImage(productId: string, formData: FormData): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  const file = formData.get("image");
  if (!(file instanceof File) || file.size < 1 || file.size > 3 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return { success: false, error: "Choose a JPG, PNG or WebP image smaller than 3 MB." };
  }

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return { success: false, error: "Image uploads need BLOB_READ_WRITE_TOKEN configured in the server environment." };

  try {
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) return { success: false, error: "The product no longer exists." };

    const fileName = file.name.replace(/[^\w.-]+/g, "-").slice(-100) || "product-image";
    const blob = await put(`products/${productId}/${fileName}`, file, {
      access: "public",
      addRandomSuffix: true,
      contentType: file.type,
      token,
    });
    await prisma.product.update({ where: { id: productId }, data: { imageUrl: blob.url } });
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/offers");
    revalidatePath("/admin");
    return { success: true, message: "Product photo uploaded and saved.", url: blob.url };
  } catch (error) {
    console.error("Biruk Mart could not upload the product image.", error);
    return { success: false, error: "The product photo could not be uploaded. Check Blob settings and retry." };
  }
}

export async function approveOrder(orderId: string): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  try {
    const outcome = await prisma.$transaction(async (transaction) => {
      const order = await transaction.order.findUnique({
        where: { id: orderId },
        select: { id: true, customer: true, status: true, paymentStatus: true },
      });
      if (!order || order.status !== "PENDING") return "This order is no longer pending.";
      if (order.paymentStatus !== "PAID") return "Verify the customer's payment receipt before approving this order.";

      const updated = await transaction.order.updateMany({
        where: { id: orderId, status: "PENDING", paymentStatus: "PAID" },
        data: { status: "PROCESSING", approvedAt: new Date() },
      });
      if (updated.count !== 1) {
        return "This order changed while you were approving it. Refresh and review it again.";
      }
      await transaction.orderActivity.create({
        data: {
          orderId: order.id,
          orderReference: order.id.slice(-8).toUpperCase(),
          customer: order.customer,
          action: "ORDER_APPROVED",
          status: "PROCESSING",
        },
      });
      return null;
    });
    if (outcome) return { success: false, error: outcome };
    await revalidateOrder(orderId);
    return { success: true, message: "Order approved. The customer can see the update on their order page." };
  } catch (error) {
    console.error("Biruk Mart could not approve the order.", error);
    return { success: false, error: "The order could not be approved." };
  }
}

export async function sendOrderUpdate(orderId: string, rawMessage: unknown): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  if (typeof orderId !== "string" || !orderId || orderId.length > 100) {
    return { success: false, error: "Choose a valid order before sending an update." };
  }
  const message = typeof rawMessage === "string" ? rawMessage.trim() : "";
  if (message.length < 3 || message.length > 500) {
    return { success: false, error: "Enter a customer update between 3 and 500 characters." };
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, customer: true, status: true },
    });
    if (!order) return { success: false, error: "That order could not be found." };

    await prisma.orderActivity.create({
      data: {
        orderId: order.id,
        orderReference: order.id.slice(-8).toUpperCase(),
        customer: order.customer,
        action: "CUSTOMER_UPDATE",
        status: order.status,
        message,
      },
    });
    await revalidateOrder(order.id);
    return { success: true, message: "Customer update saved to the order activity and tracker." };
  } catch (error) {
    console.error("Biruk Mart could not send the customer order update.", error);
    return { success: false, error: "The customer update could not be saved." };
  }
}

export async function decideReceipt(orderId: string, decision: "approve" | "reject"): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, accessToken: true, customer: true, status: true, paymentStatus: true, receiptData: true },
    });
    if (!order || !["PENDING", "APPROVED"].includes(order.status) ||
      order.paymentStatus !== "RECEIPT_SUBMITTED" || !order.receiptData) {
      return { success: false, error: "There is no new receipt waiting for review." };
    }

    const update = await prisma.$transaction(async (transaction) => {
      const result = await transaction.order.updateMany({
        where: {
          id: order.id,
          status: order.status,
          paymentStatus: "RECEIPT_SUBMITTED",
        },
        data: decision === "approve"
          ? {
            paymentStatus: "PAID",
            status: order.status === "APPROVED" ? "PROCESSING" : "PENDING",
            paidAt: new Date(),
          }
          : { paymentStatus: "REJECTED" },
      });
      if (result.count !== 1) return false;
      await transaction.orderActivity.create({
        data: {
          orderId: order.id,
          orderReference: order.id.slice(-8).toUpperCase(),
          customer: order.customer,
          action: decision === "approve" ? "PAYMENT_VERIFIED" : "PAYMENT_RECEIPT_REJECTED",
          status: decision === "approve" && order.status === "APPROVED" ? "PROCESSING" : order.status,
        },
      });
      return true;
    });
    if (!update) {
      return { success: false, error: "This receipt changed while you were reviewing it. Refresh and try again." };
    }
    await revalidateOrder(order.id);
    revalidatePath("/admin");
    return {
      success: true,
      message: decision === "approve"
        ? order.status === "PENDING"
          ? "Receipt verified. Payment is confirmed; approve the order to begin processing."
          : "Receipt verified. Order marked as paid and sent to processing."
        : "Receipt rejected; the customer can submit another.",
    };
  } catch (error) {
    console.error("Biruk Mart could not review the payment receipt.", error);
    return { success: false, error: "The receipt review could not be completed." };
  }
}

export async function updateFulfillment(orderId: string, status: "SHIPPED" | "DELIVERED"): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  try {
    const updated = await prisma.$transaction(async (transaction) => {
      const result = await transaction.order.updateMany({
        where: { id: orderId, paymentStatus: "PAID", status: status === "SHIPPED" ? "PROCESSING" : "SHIPPED" },
        data: { status },
      });
      if (result.count !== 1) return false;
      const order = await transaction.order.findUnique({
        where: { id: orderId },
        select: { customer: true },
      });
      if (!order) throw new Error("Updated order could not be found while recording its activity.");
      await transaction.orderActivity.create({
        data: {
          orderId,
          orderReference: orderId.slice(-8).toUpperCase(),
          customer: order.customer,
          action: status === "SHIPPED" ? "ORDER_SHIPPED" : "ORDER_DELIVERED",
          status,
        },
      });
      return true;
    });
    if (!updated) return { success: false, error: "Only paid orders can move to the next delivery stage." };
    await revalidateOrder(orderId);
    return { success: true, message: status === "SHIPPED" ? "Order marked as shipped." : "Order marked as delivered." };
  } catch (error) {
    console.error("Biruk Mart could not update order delivery status.", error);
    return { success: false, error: "The delivery status could not be updated." };
  }
}

export async function cancelUnpaidOrder(orderId: string): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  try {
    const order = await prisma.$transaction(async (transaction) => {
      const order = await transaction.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          accessToken: true,
          customer: true,
          status: true,
          paymentStatus: true,
          paymentProvider: true,
          paymentReference: true,
          items: { select: { productId: true, quantity: true } },
        },
      });
      if (!order || order.status === "CANCELLED" || order.paymentStatus === "PAID" || order.status === "DELIVERED") {
        throw new Error("This order cannot be cancelled from the admin panel.");
      }
      if (order.paymentProvider === "CHAPA" && order.paymentReference) {
        throw new Error("Verify the online payment before cancelling this order.");
      }

      const updated = await transaction.order.updateMany({
        where: {
          id: order.id,
          status: order.status,
          paymentStatus: order.paymentStatus,
        },
        data: {
          status: "CANCELLED",
          receiptData: null,
          receiptContentType: null,
          receiptFileName: null,
          receiptSubmittedAt: null,
        },
      });
      if (updated.count !== 1) throw new Error("This order changed while you were cancelling it. Refresh and try again.");

      for (const item of order.items) {
        await transaction.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
      await transaction.orderActivity.create({
        data: {
          orderId: order.id,
          orderReference: order.id.slice(-8).toUpperCase(),
          customer: order.customer,
          action: "ORDER_CANCELLED",
          status: "CANCELLED",
        },
      });
      return order.accessToken;
    });

    revalidatePath(`/orders/${order}`);
    revalidatePath("/admin");
    revalidatePath("/");
    return { success: true, message: "Order cancelled. Reserved stock was returned and the activity was saved." };
  } catch (error) {
    if (error instanceof Error && [
      "This order cannot be cancelled from the admin panel.",
      "Verify the online payment before cancelling this order.",
      "This order changed while you were cancelling it. Refresh and try again.",
    ].includes(error.message)) {
      return { success: false, error: error.message };
    }
    console.error("Biruk Mart could not cancel the order.", error);
    return { success: false, error: "The order could not be cancelled." };
  }
}

export async function deleteActivity(activityId: string): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  try {
    await prisma.orderActivity.delete({ where: { id: activityId } });
    revalidatePath("/admin");
    return { success: true, message: "Activity entry deleted." };
  } catch (error) {
    console.error("Biruk Mart could not delete the activity entry.", error);
    return { success: false, error: "The activity entry could not be deleted." };
  }
}

export async function clearTodayActivity(): Promise<ActionResult> {
  const unauthorized = await adminCheck();
  if (unauthorized) return unauthorized;

  try {
    const { start, end } = getUtcDayRange();
    const deleted = await prisma.orderActivity.deleteMany({
      where: { createdAt: { gte: start, lt: end } },
    });
    revalidatePath("/admin");
    return { success: true, message: `${deleted.count} activity ${deleted.count === 1 ? "entry" : "entries"} cleared.` };
  } catch (error) {
    console.error("Biruk Mart could not clear today's activity.", error);
    return { success: false, error: "Today's activity could not be cleared." };
  }
}

async function revalidateOrder(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { accessToken: true } });
  revalidatePath("/admin");
  if (order) revalidatePath(`/orders/${order.accessToken}`);
}
