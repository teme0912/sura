"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export type ReceiptUploadState = { success: boolean; message: string };

export async function submitPaymentReceipt(_state: ReceiptUploadState, formData: FormData): Promise<ReceiptUploadState> {
  const accessToken = String(formData.get("accessToken") ?? "");
  const file = formData.get("receipt");
  const paymentProvider = String(formData.get("paymentProvider") ?? "");
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(accessToken)) {
    return { success: false, message: "This order link is invalid. Reopen the private link from your order confirmation." };
  }
  if (!["BANK_TRANSFER", "TELEBIRR"].includes(paymentProvider)) {
    return { success: false, message: "Choose bank transfer or Telebirr before submitting your receipt." };
  }
  if (!(file instanceof File) || file.size < 1 || file.size > 3 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) {
    return { success: false, message: "Upload a JPG, PNG, WebP or PDF receipt smaller than 3 MB." };
  }

  try {
    const receiptData = Buffer.from(await file.arrayBuffer());
    const result = await prisma.order.updateMany({
      where: {
        accessToken,
        status: { in: ["PENDING", "APPROVED"] },
        paymentStatus: { in: ["UNPAID", "REJECTED"] },
        paymentReference: null,
        OR: [{ paymentProvider: null }, { paymentProvider }],
      },
      data: {
        paymentProvider,
        receiptData,
        receiptContentType: file.type,
        receiptFileName: file.name.replace(/[^\w.-]+/g, "-").slice(-100) || "payment-receipt",
        receiptSubmittedAt: new Date(),
        paymentStatus: "RECEIPT_SUBMITTED",
      },
    });
    if (result.count !== 1) {
      return { success: false, message: "This order is not currently accepting a receipt. Refresh the page to see its latest status." };
    }

    revalidatePath(`/orders/${accessToken}`);
    revalidatePath("/admin");
    return { success: true, message: "Receipt received securely. The store will verify your payment before approving the order." };
  } catch (error) {
    console.error("Biruk Mart could not securely save a payment receipt.", error);
    return { success: false, message: "We could not save the receipt. Please retry in a moment." };
  }
}
