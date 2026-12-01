"use client";

import { useState, useTransition, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Archive, CalendarDays, CheckCircle2, CircleDollarSign, ClipboardList, Eye, PackageCheck, Plus,
  RefreshCcw, RotateCcw, Save, ShoppingBasket, Store, Trash2, Upload, XCircle,
} from "lucide-react";
import {
  archiveProduct, approveOrder, cancelUnpaidOrder, clearTodayActivity, decideReceipt, deleteActivity,
  restoreProduct, saveCategory, saveProduct, saveStoreSettings, sendOrderUpdate, updateFulfillment, uploadProductImage,
  type ActionResult,
} from "./actions";
import { logoutAdmin } from "./login/actions";

type Product = {
  id: string; name: string; description: string | null; price: number; stock: number;
  imageUrl: string | null; isActive: boolean; categoryId: string;
  category: { name: string };
};
type Category = { id: string; name: string };
type Order = {
  id: string; customer: string; phone: string | null; address: string;
  total: number; currency: string; status: string; paymentStatus: string; paymentProvider: string | null;
  receiptFileName: string | null; createdAt: string;
  items: Array<{ quantity: number; price: number; product: { name: string } }>;
};
type ActivityEntry = {
  id: string; orderId: string; orderReference: string; customer: string;
  action: string; status: string; message: string | null; createdAt: string;
};
type Settings = {
  currency: "ETB" | "USD" | "EUR"; deliveryThreshold: number;
  bankName: string; accountHolder: string; accountNumber: string; telebirrNumber: string; transferInstructions: string;
};

export function AdminDashboard({
  products, categories, orders, activity, stats, settings,
}: {
  products: Product[]; categories: Category[]; orders: Order[];
  activity: ActivityEntry[];
  stats: { pendingCount: number; receiptCount: number; activeProductCount: number; orderCount: number };
  settings: Settings;
}) {
  const [tab, setTab] = useState("overview");
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult>, closeEditor = false) {
    startTransition(async () => {
      const result = await action();
      setNotice(result);
      if (result.success && closeEditor) setEditing(null);
    });
  }

  function submitForm(event: FormEvent<HTMLFormElement>, action: (formData: FormData) => Promise<ActionResult>, closeEditor = false) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    run(() => action(formData), closeEditor);
  }

  function submitOrderUpdate(event: FormEvent<HTMLFormElement>, orderId: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const message = new FormData(form).get("message");
    run(async () => {
      const result = await sendOrderUpdate(orderId, message);
      if (result.success) form.reset();
      return result;
    });
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
        <Link className="admin-brand" href="/admin">
          <span className="admin-brand-icon"><ShoppingBasket size={26} /></span>
          <span><b>Biruk</b> <strong>Mart</strong><small>Store administration</small></span>
        </Link>
        <nav className="admin-tabs" aria-label="Administration sections">
          {[
            ["overview", "Overview"], ["products", "Products"], ["orders", "Orders"], ["activity", "Daily activity"], ["settings", "Settings"],
          ].map(([value, label]) => (
            <button key={value} className={tab === value ? "active" : ""} onClick={() => setTab(value)}>{label}</button>
          ))}
        </nav>
        <form action={logoutAdmin}><button className="admin-logout" type="submit">Sign out</button></form>
      </header>

      {notice && (
        <div className={notice.success ? "admin-notice success" : "admin-notice error"} role="status">
          {notice.success ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
          {notice.success ? notice.message : notice.error}
          <button onClick={() => setNotice(null)} aria-label="Dismiss"><XCircle size={15} /></button>
        </div>
      )}

      <div className="admin-content">
        {tab === "overview" && (
          <>
            <div className="admin-heading"><div><span className="admin-eyebrow">STORE CONTROL</span><h1>Good to see you.</h1></div></div>
            <div className="admin-stats">
              <article><span><ShoppingBasket size={20} /></span><strong>{stats.orderCount}</strong><small>Total orders</small></article>
              <article><span><PackageCheck size={20} /></span><strong>{stats.pendingCount}</strong><small>Pending orders</small></article>
              <article><span><CircleDollarSign size={20} /></span><strong>{stats.receiptCount}</strong><small>Receipts to review</small></article>
              <article><span><Store size={20} /></span><strong>{stats.activeProductCount}</strong><small>Active products</small></article>
            </div>
            <section className="admin-panel"><div className="admin-panel-heading"><h2>Recent orders</h2><button onClick={() => setTab("orders")}>View all</button></div>
              <OrderTable orders={orders.slice(0, 8)} run={run} />
            </section>
          </>
        )}

        {tab === "products" && (
          <>
            <div className="admin-heading"><div><span className="admin-eyebrow">CATALOG</span><h1>Products</h1></div><button className="admin-primary-button" onClick={() => setEditing({ id: "", name: "", description: "", price: 0, stock: 0, imageUrl: "", isActive: true, categoryId: categories[0]?.id ?? "", category: { name: "" } })}><Plus size={17} /> Add product</button></div>
            <section className="admin-panel">
              <div className="admin-product-grid">
                {products.map((product) => (
                  <article className={product.isActive ? "admin-product" : "admin-product archived"} key={product.id}>
                    {product.imageUrl && (
                      <Image
                        className="admin-product-image"
                        src={product.imageUrl}
                        alt={`${product.name} product photo`}
                        width={72}
                        height={72}
                        unoptimized
                      />
                    )}
                    <div><strong>{product.name}</strong><span>{product.category.name}</span></div>
                    <small>{product.price.toFixed(2)} · {product.stock} in stock</small>
                    <div className="admin-product-actions">
                      <button onClick={() => setEditing(product)}><RefreshCcw size={14} /> Edit</button>
                      {product.isActive
                        ? <button onClick={() => run(() => archiveProduct(product.id))}><Archive size={14} /> Archive</button>
                        : <button onClick={() => run(() => restoreProduct(product.id))}><RotateCcw size={14} /> Restore</button>}
                    </div>
                    {product.isActive && (
                      <form onSubmit={(event) => submitForm(event, (formData) => uploadProductImage(product.id, formData))} className="admin-upload">
                        <input type="file" name="image" accept="image/jpeg,image/png,image/webp" required />
                        <button type="submit" disabled={isPending}><Upload size={14} /> Photo</button>
                      </form>
                    )}
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === "orders" && (
          <>
            <div className="admin-heading"><div><span className="admin-eyebrow">SALES</span><h1>Orders</h1></div></div>
            <section className="admin-panel"><OrderTable orders={orders} run={run} /></section>
          </>
        )}

        {tab === "activity" && (
          <>
            <div className="admin-heading">
              <div><span className="admin-eyebrow"><CalendarDays size={14} /> ORDER HISTORY</span><h1>Daily activity</h1></div>
              {activity.length > 0 && (
                <button className="admin-secondary-button" onClick={() => {
                  if (window.confirm("Delete all of today's activity entries? Orders themselves will remain unchanged.")) {
                    run(() => clearTodayActivity());
                  }
                }} disabled={isPending}>
                  <Trash2 size={16} /> Clear today
                </button>
              )}
            </div>
            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div><h2>Today’s order updates</h2><p className="admin-activity-help">Pending, payment, approval, cancellation and delivery events are saved here.</p></div>
                <span className="admin-count-pill">{activity.length} {activity.length === 1 ? "event" : "events"}</span>
              </div>
              {activity.length === 0 ? (
                <p className="admin-empty">No order activity has been recorded today.</p>
              ) : (
                <div className="admin-activity-list">
                  {activity.map((entry) => (
                    <article className="admin-activity-entry" key={entry.id}>
                      <span className={`admin-activity-icon status-${entry.status.toLowerCase()}`}><ClipboardList size={17} /></span>
                      <div className="admin-activity-copy">
                        <strong>{activityTitle(entry.action)}</strong>
                        <span>{entry.customer} · Order #{entry.orderReference}</span>
                        {entry.message && <p className="admin-activity-message">{entry.message}</p>}
                      </div>
                      <span className={`admin-activity-status status-${entry.status.toLowerCase()}`}>{entry.status.toLowerCase()}</span>
                      <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
                      <button className="admin-activity-delete" aria-label={`Delete ${activityTitle(entry.action)} for order ${entry.orderReference}`} disabled={isPending} onClick={() => {
                        if (window.confirm("Delete this activity entry? The order itself will remain unchanged.")) {
                          run(() => deleteActivity(entry.id));
                        }
                      }}><Trash2 size={15} /></button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {tab === "settings" && (
          <>
            <div className="admin-heading"><div><span className="admin-eyebrow">STORE CONFIGURATION</span><h1>Settings</h1></div></div>
            <div className="admin-settings-grid">
              <section className="admin-panel">
                <h2>Store and payments</h2>
                <p className="admin-settings-help">Customers pay by bank transfer or Telebirr before approval. Add your payment details here, then review their uploaded receipts in Orders.</p>
                <form className="admin-form" onSubmit={(event) => submitForm(event, saveStoreSettings)}>
                  <label>Currency<select name="currency" defaultValue={settings.currency}><option>ETB</option><option>USD</option><option>EUR</option></select></label>
                  <label>Free-delivery threshold<input name="deliveryThreshold" type="number" min="0" step="0.01" defaultValue={settings.deliveryThreshold} /></label>
                  <label>Bank name<input name="bankName" maxLength={100} defaultValue={settings.bankName} /></label>
                  <label>Account holder<input name="accountHolder" maxLength={120} defaultValue={settings.accountHolder} /></label>
                  <label>Account number<input name="accountNumber" maxLength={40} defaultValue={settings.accountNumber} /></label>
                  <label>Telebirr number<input name="telebirrNumber" type="tel" maxLength={20} defaultValue={settings.telebirrNumber} /></label>
                  <label>Transfer instructions<textarea name="transferInstructions" maxLength={500} rows={4} defaultValue={settings.transferInstructions} /></label>
                  <button className="admin-primary-button" type="submit" disabled={isPending}><Save size={16} /> Save settings</button>
                </form>
              </section>
              <section className="admin-panel">
                <h2>Categories</h2>
                <div className="category-admin-list">{categories.map((category) => <span key={category.id}>{category.name}</span>)}</div>
                <form className="admin-form" onSubmit={(event) => submitForm(event, saveCategory)}>
                  <label>New category name<input name="name" minLength={2} maxLength={80} required /></label>
                  <button className="admin-primary-button" type="submit" disabled={isPending}><Plus size={16} /> Add category</button>
                </form>
              </section>
            </div>
          </>
        )}
      </div>

      {editing && (
        <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}>
          <form className="admin-modal" onSubmit={(event) => submitForm(event, saveProduct, true)}>
            <div className="admin-modal-heading"><h2>{editing.id ? "Edit product" : "Add product"}</h2><button type="button" onClick={() => setEditing(null)}><XCircle size={20} /></button></div>
            <input type="hidden" name="id" value={editing.id} />
            <label>Name<input name="name" defaultValue={editing.name} minLength={2} maxLength={120} required /></label>
            <label>Category<select name="categoryId" defaultValue={editing.categoryId} required>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
            <label>Description<textarea name="description" defaultValue={editing.description ?? ""} maxLength={1000} rows={3} /></label>
            <div className="admin-form-row"><label>Price<input name="price" type="number" min="0" step="0.01" defaultValue={editing.price} required /></label><label>Stock<input name="stock" type="number" min="0" step="1" defaultValue={editing.stock} required /></label></div>
            <label>Image URL<input name="imageUrl" type="url" defaultValue={editing.imageUrl ?? ""} /></label>
            <button className="admin-primary-button" type="submit" disabled={isPending}><Save size={16} /> Save product</button>
          </form>
        </div>
      )}
    </main>
  );

  function activityTitle(action: string) {
    const labels: Record<string, string> = {
      ORDER_PLACED: "Order placed",
      CUSTOMER_UPDATE: "Customer update sent",
      ORDER_APPROVED: "Order approved",
      PAYMENT_VERIFIED: "Payment verified",
      PAYMENT_RECEIPT_REJECTED: "Payment receipt rejected",
      ORDER_CANCELLED: "Order cancelled",
      ORDER_SHIPPED: "Order shipped",
      ORDER_DELIVERED: "Order delivered",
    };
    return labels[action] ?? "Order updated";
  }

  function OrderTable({ orders, run }: { orders: Order[]; run: (action: () => Promise<ActionResult>) => void }) {
    return (
      <div className="admin-order-list">
        {orders.length === 0 ? <p className="admin-empty">No orders have been placed yet.</p> : orders.map((order) => (
          <article className="admin-order" key={order.id}>
            <div className="admin-order-main">
              <strong>{order.customer}</strong>
              <small>Order #{order.id.slice(-8).toUpperCase()} · {new Date(order.createdAt).toLocaleDateString()}</small>
              <span className={`admin-order-status status-${order.status.toLowerCase()}`}>{order.status.toLowerCase().replace(/_/g, " ")}</span>
            </div>
            <div className="admin-order-meta">
              <small>{order.paymentProvider === "TELEBIRR" ? "Telebirr" : order.paymentProvider === "BANK_TRANSFER" ? "Bank transfer" : "Payment"}</small>
              <span className={`admin-order-payment-status status-${order.paymentStatus.toLowerCase()}`}>{order.paymentStatus.toLowerCase().replace(/_/g, " ")}</span>
              <b>{order.total.toFixed(2)} {order.currency}</b>
            </div>
            <div className="admin-order-actions">
              {order.status === "PENDING" && order.paymentStatus === "PAID" && <button onClick={() => run(() => approveOrder(order.id))}>Approve &amp; process</button>}
              {order.status === "PENDING" && order.paymentStatus === "UNPAID" && <small className="admin-awaiting-payment">Waiting for customer payment</small>}
              {order.status === "PENDING" && order.paymentStatus === "REJECTED" && <small className="admin-awaiting-payment">Waiting for a new receipt</small>}
              {order.paymentStatus === "RECEIPT_SUBMITTED" && <><a href={`/admin/receipts/${order.id}`} target="_blank" rel="noreferrer"><Eye size={14} /> View receipt</a><button onClick={() => run(() => decideReceipt(order.id, "approve"))}>Verify payment</button><button onClick={() => run(() => decideReceipt(order.id, "reject"))}>Reject</button></>}
              {order.status === "PROCESSING" && <button onClick={() => run(() => updateFulfillment(order.id, "SHIPPED"))}>Mark shipped</button>}
              {order.status === "SHIPPED" && <button onClick={() => run(() => updateFulfillment(order.id, "DELIVERED"))}>Mark delivered</button>}
              {!["CANCELLED", "DELIVERED"].includes(order.status) && order.paymentStatus !== "PAID" && <button className="danger" onClick={() => {
                if (window.confirm("Cancel this unpaid order? Its reserved stock will return to inventory, and the activity record will be saved.")) {
                  run(() => cancelUnpaidOrder(order.id));
                }
              }}>Cancel order</button>}
            </div>
            <details className="admin-order-details">
              <summary>View items and delivery details</summary>
              <div className="admin-order-details-grid">
                <div>
                  <strong>Items in this order</strong>
                  <ul>
                    {order.items.map((item, index) => (
                      <li key={`${item.product.name}-${index}`}>
                        <span>{item.product.name} × {item.quantity}</span>
                        <small>{(item.price * item.quantity).toFixed(2)} {order.currency}</small>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <strong>Delivery details</strong>
                  <p>{order.address}</p>
                  {order.phone && <p><b>Phone:</b> {order.phone}</p>}
                </div>
              </div>
            </details>
            <form className="admin-order-update-form" onSubmit={(event) => submitOrderUpdate(event, order.id)}>
              <label>
                <span>Message for the customer</span>
                <textarea name="message" minLength={3} maxLength={500} rows={2} placeholder="Share an update or explain what the customer should do next..." required />
              </label>
              <button type="submit" disabled={isPending}>Save to activity</button>
            </form>
          </article>
        ))}
      </div>
    );
  }
}
