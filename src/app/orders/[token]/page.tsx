import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, BadgeCheck, Clock3, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/money";
import { getStoreSettings } from "@/lib/store-settings";
import { PaymentMethodPicker } from "./payment-method-picker";
import { OrderStatusRefresh } from "./order-status-refresh";

export const metadata: Metadata = {
  title: "Your order | Biruk Mart",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const instant = false;

const statusLabels: Record<string, string> = {
  PENDING: "Waiting for payment",
  APPROVED: "Approved — payment needed",
  PROCESSING: "Payment verified — preparing order",
  SHIPPED: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export default async function OrderStatusPage({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) notFound();

  const [order, settings] = await Promise.all([
    prisma.order.findUnique({
      where: { accessToken: token },
      select: {
        id: true,
        total: true,
        currency: true,
        status: true,
        paymentStatus: true,
        paymentProvider: true,
        createdAt: true,
        receiptFileName: true,
        items: {
          select: { quantity: true, price: true, product: { select: { name: true, category: { select: { name: true } } } } },
        },
      },
    }),
    getStoreSettings(),
  ]);
  if (!order) notFound();

  const customerUpdates = await prisma.orderActivity.findMany({
    where: { orderId: order.id, action: "CUSTOMER_UPDATE", message: { not: null } },
    select: { id: true, message: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const canUploadReceipt = ["PENDING", "APPROVED"].includes(order.status) &&
    ["UNPAID", "REJECTED"].includes(order.paymentStatus) &&
    [null, "BANK_TRANSFER", "TELEBIRR"].includes(order.paymentProvider);
  const orderNumber = order.id.slice(-8).toUpperCase();
  const orderTotal = Number(order.total);
  const availablePaymentMethods: Array<{
    provider: "BANK_TRANSFER" | "TELEBIRR";
    title: string;
    description: string;
    configured: boolean;
    bankName: string | null;
    accountHolder: string | null;
    accountNumber: string | null;
    telebirrNumber: string | null;
    transferInstructions: string | null;
  }> = [
    {
      provider: "BANK_TRANSFER",
      title: "Bank transfer",
      description: "Transfer the exact total to the bank account, then send a screenshot of the receipt.",
      configured: Boolean(settings.accountNumber && settings.accountHolder),
      bankName: settings.bankName,
      accountHolder: settings.accountHolder,
      accountNumber: settings.accountNumber,
      telebirrNumber: settings.telebirrNumber,
      transferInstructions: settings.transferInstructions,
    },
    {
      provider: "TELEBIRR",
      title: "Telebirr",
      description: "Send the exact total to the Telebirr number, then upload your payment screenshot.",
      configured: Boolean(settings.telebirrNumber && settings.accountHolder),
      bankName: settings.bankName,
      accountHolder: settings.accountHolder,
      accountNumber: settings.accountNumber,
      telebirrNumber: settings.telebirrNumber,
      transferInstructions: settings.transferInstructions,
    },
  ];
  const paymentMethods = availablePaymentMethods.filter(
    (method) => !order.paymentProvider || method.provider === order.paymentProvider,
  );

  return (
    <main className="customer-order-page">
      <header className="customer-order-header">
        <Link className="admin-brand" href="/">
          <span className="admin-brand-icon"><PackageCheck size={25} /></span>
          <span><b>Biruk</b> <strong>Mart</strong><small>Order center</small></span>
        </Link>
        <Link className="customer-back-link" href="/"><ArrowLeft size={17} /> Continue shopping</Link>
      </header>

      <div className="customer-order-content">
        <section className="customer-order-intro">
          <span className="admin-eyebrow"><ShieldCheck size={15} /> PRIVATE ORDER PAGE</span>
          <h1>Order #{orderNumber}</h1>
          <p>Keep this private link to follow your order and complete payment securely.</p>
        </section>
        <OrderStatusRefresh />

        <div className="customer-order-grid">
          <section className="customer-order-card">
            <div className={`order-status-banner status-${order.status.toLowerCase()}`}>
              {order.status === "DELIVERED" ? <BadgeCheck size={20} /> : order.status === "SHIPPED" ? <Truck size={20} /> : <Clock3 size={20} />}
              <span>{statusLabels[order.status] ?? "Order status updated"}</span>
            </div>
            <p className="order-status-explanation">{getOrderMessage(order.status, order.paymentStatus)}</p>
            <p className="customer-order-live">This page checks for order updates automatically every 30 seconds.</p>
            {customerUpdates.length > 0 && (
              <section className="customer-order-updates" aria-label="Messages from the store">
                <h2>Messages from the store</h2>
                {customerUpdates.map((update) => (
                  <article className="customer-order-update" key={update.id}>
                    <p>{update.message}</p>
                    <time dateTime={update.createdAt.toISOString()}>
                      {update.createdAt.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
                    </time>
                  </article>
                ))}
              </section>
            )}
            <div className="customer-order-lines">
              {order.items.map((item, index) => (
                <article className="customer-order-line" key={`${item.product.name}-${index}`}>
                  <span><small>{item.product.category.name}</small><strong>{item.product.name}</strong><small>Quantity: {item.quantity}</small></span>
                  <b>{formatMoney(Number(item.price) * item.quantity, order.currency as "ETB" | "USD" | "EUR")}</b>
                </article>
              ))}
            </div>
            <div className="customer-order-total"><span>Order total</span><strong>{formatMoney(orderTotal, order.currency as "ETB" | "USD" | "EUR")}</strong></div>
            <p className="customer-order-date">Placed {order.createdAt.toLocaleDateString("en", { dateStyle: "long" })}</p>
          </section>

          <section className="payment-instructions-card">
            <div className="payment-panel-heading">
              <span className="payment-card-icon"><ShieldCheck size={22} /></span>
              <div>
                <span className="admin-eyebrow">SECURE PAYMENT</span>
                <h2>{order.paymentStatus === "PAID" ? "Payment confirmed" : order.paymentStatus === "RECEIPT_SUBMITTED" ? "Receipt submitted" : "Choose how to pay"}</h2>
              </div>
            </div>
            {order.status === "CANCELLED" ? (
              <p>This order was cancelled. Contact customer support if you already sent a transfer.</p>
            ) : order.paymentStatus === "PAID" ? (
              <div className="payment-confirmed"><BadgeCheck size={19} /><p>Your payment has been verified. {order.status === "PENDING" ? "The store will approve your order before preparing it." : "We’ll update this page as your order is prepared and delivered."}</p></div>
            ) : order.paymentStatus === "RECEIPT_SUBMITTED" ? (
              <div className="receipt-review-state"><Clock3 size={19} /><p>Receipt <strong>{order.receiptFileName}</strong> received. The store will verify the transfer before approving your order.</p></div>
            ) : order.paymentProvider === "CHAPA" ? (
              <p className="payment-setup-note" role="status">Online card checkout is no longer available for this order. Contact the store before sending payment so the payment method can be confirmed safely.</p>
            ) : (
              <PaymentMethodPicker
                accessToken={token}
                amount={formatMoney(orderTotal, order.currency as "ETB" | "USD" | "EUR")}
                methods={paymentMethods}
                initialProvider={order.paymentProvider === "BANK_TRANSFER" || order.paymentProvider === "TELEBIRR" ? order.paymentProvider : null}
                canUploadReceipt={canUploadReceipt}
                receiptRejected={order.paymentStatus === "REJECTED"}
              />
            )}
          </section>
        </div>
        <p className="customer-order-privacy"><ShieldCheck size={15} /> This private order link is the only way to view its details. Don’t share it publicly.</p>
      </div>
    </main>
  );
}

function getOrderMessage(status: string, paymentStatus: string) {
  if (status === "CANCELLED") return "This order was cancelled. Contact the store if you already sent a payment.";
  if (status === "DELIVERED") return "Your order has been delivered. Thank you for shopping with Biruk Mart.";
  if (status === "SHIPPED") return "Your order is on its way. Revisit this private page to follow any further updates.";
  if (status === "PROCESSING") return "Your order is approved and being prepared. We’ll update this page when it is on the way.";
  if (paymentStatus === "RECEIPT_SUBMITTED") return "Your payment receipt is with the store for review. We’ll update this page when it has been checked.";
  if (paymentStatus === "PAID") return "Your payment is confirmed. The store will approve your order before preparing it.";
  if (paymentStatus === "REJECTED") return "Your receipt needs attention. Check the amount and payment details, then upload a new receipt below.";
  return "Your order is pending. Complete payment using the instructions below, then upload your receipt.";
}
