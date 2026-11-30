import { createProductAction, updateProductAction } from "@/app/actions/merchant";
import { transitionOrderAction } from "@/app/actions/orders";
import { ErrorBanner } from "@/components/error-banner";
import { requireRole } from "@/lib/auth";
import { formatMoney, statusLabel } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

const merchantActions: Record<string, { label: string; next: string }[]> = {
  PLACED: [
    { label: "Accept order", next: "ACCEPTED" },
    { label: "Decline", next: "REJECTED" },
  ],
  ACCEPTED: [{ label: "Start preparing", next: "PREPARING" }],
  PREPARING: [{ label: "Ready for pickup", next: "READY_FOR_PICKUP" }],
};

export default async function MerchantPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireRole("MERCHANT");
  if (!session.merchantId) redirect("/?error=merchant-not-found");
  const [merchant, params] = await Promise.all([
    prisma.merchant.findUnique({
      where: { id: session.merchantId },
      include: {
        products: { orderBy: { name: "asc" } },
        orders: {
          include: { customer: true, items: true, address: true, driver: true },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    searchParams,
  ]);
  if (!merchant) redirect("/?error=merchant-not-found");

  const activeOrders = merchant.orders.filter(
    (order) => !["DELIVERED", "REJECTED", "CANCELLED"].includes(order.status),
  );
  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div><p className="eyebrow">Merchant workspace</p><h1>{merchant.name}</h1><p>{merchant.description} · {merchant.isActive ? "Shop open" : "Shop paused"}</p></div>
        <span className="tag">{merchant.kind === "FOOD" ? "Food" : "Grocery"}</span>
      </div>
      <ErrorBanner code={params.error} />
      <div className="metric-grid">
        <div className="metric-card"><span>Open orders</span><strong>{activeOrders.length}</strong></div>
        <div className="metric-card"><span>Catalog items</span><strong>{merchant.products.length}</strong></div>
        <div className="metric-card"><span>Items in stock</span><strong>{merchant.products.filter((product) => product.stock > 0 && product.isAvailable).length}</strong></div>
      </div>

      <section className="dashboard-section">
        <div className="section-heading"><div><p className="eyebrow">Fulfillment</p><h2>Order queue</h2></div></div>
        {merchant.orders.length === 0 ? <p className="empty-inline">New orders will show up here.</p> : (
          <div className="order-list">
            {merchant.orders.map((order) => (
              <article className="order-card compact-order" key={order.id}>
                <div className="order-card-heading">
                  <div><span className="tag">#{order.id.slice(-6).toUpperCase()}</span><h3>{order.customer.name}</h3><p>{order.createdAt.toLocaleString()} · {order.address.line1}, {order.address.city}</p></div>
                  <span className={`status-pill status-${order.status.toLowerCase()}`}>{statusLabel(order.status)}</span>
                </div>
                <div className="order-items">
                  {order.items.map((item) => <div key={item.id}><span>{item.quantity} × {item.productName}</span><strong>{formatMoney(item.lineTotalCents)}</strong></div>)}
                </div>
                <div className="order-footer"><span>{order.driver ? `Driver: ${order.driver.name}` : "No driver assigned yet"} · Cash on delivery</span><strong>{formatMoney(order.totalCents)}</strong></div>
                <div className="action-row">
                  {(merchantActions[order.status] ?? []).map((action) => (
                    <form action={transitionOrderAction} key={action.next}>
                      <input type="hidden" name="orderId" value={order.id} />
                      <input type="hidden" name="status" value={action.next} />
                      <button className={`button ${action.next === "REJECTED" ? "button-outline-danger" : "button-dark"} button-small`} type="submit">{action.label}</button>
                    </form>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="dashboard-section">
        <div className="section-heading"><div><p className="eyebrow">What you offer</p><h2>Your catalog</h2></div></div>
        <div className="catalog-grid">
          {merchant.products.map((product) => (
            <form action={updateProductAction} className="catalog-item" key={product.id}>
              <input type="hidden" name="productId" value={product.id} />
              <label>Product name<input name="name" defaultValue={product.name} required /></label>
              <label>Description<input name="description" defaultValue={product.description} /></label>
              <div className="catalog-input-row">
                <label>Price ($)<input type="number" name="price" defaultValue={(product.priceCents / 100).toFixed(2)} min="0.01" step="0.01" required /></label>
                <label>Stock<input type="number" name="stock" defaultValue={product.stock} min="0" step="1" required /></label>
              </div>
              <div className="catalog-actions">
                <label className="checkbox-label"><input type="checkbox" name="isAvailable" defaultChecked={product.isAvailable} /> Available</label>
                <button className="button button-outline button-small" type="submit">Save changes</button>
              </div>
            </form>
          ))}
        </div>
        <form action={createProductAction} className="new-product-form">
          <h3>Add a catalog item</h3>
          <div className="catalog-input-row">
            <label>Name<input name="name" minLength={2} maxLength={100} required /></label>
            <label>Description<input name="description" maxLength={300} /></label>
            <label>Price ($)<input type="number" name="price" min="0.01" step="0.01" required /></label>
            <label>Stock<input type="number" name="stock" min="0" step="1" required /></label>
          </div>
          <button className="button button-dark button-small" type="submit">Add product</button>
        </form>
      </section>
    </div>
  );
}
