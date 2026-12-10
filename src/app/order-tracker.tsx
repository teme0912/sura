"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { AlertCircle, ArrowRight, BadgeCheck, Clock3, PackageCheck, Search, Truck } from "lucide-react";
import { lookupOrderStatus } from "./actions";
import { useLanguage } from "@/lib/language";

type LookupResult = Awaited<ReturnType<typeof lookupOrderStatus>>;

const activityLabels: Record<string, string> = {
  ORDER_PLACED: "Order received",
  CUSTOMER_UPDATE: "Message from the store",
  PAYMENT_VERIFIED: "Payment verified by the store",
  PAYMENT_RECEIPT_REJECTED: "Payment receipt needs attention",
  ORDER_APPROVED: "Order approved and sent for preparation",
  ORDER_SHIPPED: "Order marked as shipped",
  ORDER_DELIVERED: "Order marked as delivered",
  ORDER_CANCELLED: "Order cancelled",
};

function getStatusTitle(status: string, paymentStatus: string) {
  if (status === "CANCELLED") return "Order cancelled";
  if (status === "DELIVERED") return "Delivered";
  if (status === "SHIPPED") return "On the way";
  if (status === "PROCESSING") return "Approved — preparing your order";
  if (status === "APPROVED") return "Approved — payment needed";
  if (paymentStatus === "RECEIPT_SUBMITTED") return "Payment receipt under review";
  if (paymentStatus === "REJECTED") return "Payment receipt needs attention";
  if (paymentStatus === "PAID") return "Payment verified — awaiting approval";
  return "Pending — payment not received";
}

function getStatusMessage(status: string, paymentStatus: string) {
  if (status === "CANCELLED") return "This order was cancelled. Contact the store if you already sent a payment.";
  if (status === "DELIVERED") return "Your order has been delivered. Thank you for shopping with Biruk Mart.";
  if (status === "SHIPPED") return "Your order is on its way. Check back here for further updates.";
  if (status === "PROCESSING") return "The store approved your order and is preparing it for delivery.";
  if (status === "APPROVED") return "The store approved your order. Follow the private order page to complete payment.";
  if (paymentStatus === "RECEIPT_SUBMITTED") return "The store is reviewing your payment receipt. This status updates after review.";
  if (paymentStatus === "REJECTED") return "Please open your private order page to check the payment instructions and submit a new receipt.";
  if (paymentStatus === "PAID") return "Your payment is confirmed. The store will approve your order before preparing it.";
  return "Your order is waiting for payment. Open your private order page for payment instructions.";
}

export function OrderTracker() {
  const { language, t } = useLanguage();
  const [orderNumber, setOrderNumber] = useState("");
  const [lookup, setLookup] = useState<LookupResult | null>(null);
  const [refreshError, setRefreshError] = useState("");
  const [isPending, startTransition] = useTransition();
  const trackedOrderNumber = lookup?.success ? lookup.orderNumber : null;

  useEffect(() => {
    if (!trackedOrderNumber) return;

    let active = true;
    const timer = window.setInterval(() => {
      void lookupOrderStatus(trackedOrderNumber)
        .then((result) => {
          if (!active) return;
          if (result.success) {
            setLookup(result);
            setRefreshError("");
          } else {
            setRefreshError(result.error);
          }
        })
        .catch((error) => {
          if (!active) return;
          console.error("Biruk Mart could not refresh the customer order status.", error);
          setRefreshError("We couldn't refresh the status just now. Please try again shortly.");
        });
    }, 30_000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [trackedOrderNumber]);

  function submitLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLookup(null);
    setRefreshError("");
    startTransition(async () => {
      try {
        setLookup(await lookupOrderStatus(orderNumber));
      } catch (error) {
        console.error("Biruk Mart could not look up an order.", error);
        setLookup({ success: false, error: t("We couldn't check your order right now. Please try again.") });
      }
    });
  }

  return (
    <section className="order-tracker" aria-labelledby="order-tracker-title">
      <div className="order-tracker-intro">
        <span className="home-eyebrow"><PackageCheck size={15} /> {t("Order updates")}</span>
        <h2 id="order-tracker-title">{t("Track your order")}</h2>
        <p>{t("Enter the last 8 characters of your order number to see its current status and store updates.")}</p>
      </div>

      <form className="order-tracker-form" onSubmit={submitLookup}>
        <label className="order-tracker-field" htmlFor="order-tracker-number">
          <span>{t("Order number")}</span>
          <input
            id="order-tracker-number"
            name="orderNumber"
            value={orderNumber}
            onChange={(event) => {
              setOrderNumber(event.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase());
              setLookup(null);
              setRefreshError("");
            }}
            placeholder={t("e.g. 3A1B2C4D")}
            autoComplete="off"
            minLength={8}
            maxLength={8}
            pattern="[A-Za-z0-9]{8}"
            required
          />
        </label>
        <button className="order-tracker-button" type="submit" disabled={isPending}>
          {isPending ? <Clock3 size={17} /> : <Search size={17} />}
          {isPending ? t("Checking...") : t("Check status")}
          {!isPending && <ArrowRight size={16} />}
        </button>
      </form>

      {lookup && !lookup.success && (
        <p className="order-tracker-error" role="alert"><AlertCircle size={17} />{t(lookup.error)}</p>
      )}

      {lookup?.success && (
        <div className="order-tracker-result" aria-live="polite">
          <div className={`order-tracker-status status-${lookup.status.toLowerCase()}`}>
            {lookup.status === "DELIVERED" ? <BadgeCheck size={20} /> : lookup.status === "SHIPPED" ? <Truck size={20} /> : <Clock3 size={20} />}
            <div>
              <strong>Order #{lookup.orderNumber} · {t(getStatusTitle(lookup.status, lookup.paymentStatus))}</strong>
              <p>{t(getStatusMessage(lookup.status, lookup.paymentStatus))}</p>
              <small>{t("Last updated {date}", { date: new Date(lookup.updatedAt).toLocaleString(language === "am" ? "am-ET" : "en", { dateStyle: "medium", timeStyle: "short" }) })}</small>
            </div>
          </div>

          {lookup.activities.length > 0 && (
            <ol className="order-tracker-activity" aria-label={t("Order updates")}>
              {lookup.activities.map((activity, index) => (
                <li key={`${activity.action}-${activity.createdAt}-${index}`}>
                  <span>{t(activityLabels[activity.action] ?? "Order status updated")}</span>
                  {activity.message && <p>{activity.message}</p>}
                  <time dateTime={activity.createdAt}>
                    {new Date(activity.createdAt).toLocaleString(language === "am" ? "am-ET" : "en", { dateStyle: "medium", timeStyle: "short" })}
                  </time>
                </li>
              ))}
            </ol>
          )}
          {refreshError && <p className="order-tracker-refresh-note" role="status">{t(refreshError)}</p>}
          <p className="order-tracker-private-note">{t("Payment details and receipt actions are available from the private order link provided after checkout.")}</p>
        </div>
      )}
    </section>
  );
}
