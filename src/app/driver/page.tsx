import { transitionOrderAction } from "@/app/actions/orders";
import { ErrorBanner } from "@/components/error-banner";
import { requireRole } from "@/lib/auth";
import { formatMoney, statusLabel } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const driverActions: Record<string, { label: string; next: string }[]> = {
  READY_FOR_PICKUP: [{ label: "Confirm pickup", next: "PICKED_UP" }],
  PICKED_UP: [{ label: "Start delivery", next: "OUT_FOR_DELIVERY" }],
  OUT_FOR_DELIVERY: [{ label: "Mark delivered · cash collected", next: "DELIVERED" }],
};

export default async function DriverPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireRole("DRIVER");
  const [orders, params] = await Promise.all([
    prisma.order.findMany({
      where: { driverId: session.userId },
      include: { merchant: true, customer: true, address: true, items: true },
      orderBy: { createdAt: "asc" },
    }),
    searchParams,
  ]);
  const activeOrders = orders.filter((order) =>
    ["READY_FOR_PICKUP", "PICKED_UP", "OUT_FOR_DELIVERY"].includes(order.status),
  );

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div><p className="eyebrow">Delivery workspace</p><h1>Hi, {session.name.split(" ")[0]}.</h1><p>Your assigned stops and delivery progress.</p></div>
        <span className="driver-icon" aria-hidden="true">↗</span>
      </div>
      <ErrorBanner code={params.error} />
      <div className="metric-grid">
        <div className="metric-card"><span>Active assignments</span><strong>{activeOrders.length}</strong></div>
        <div className="metric-card"><span>Completed deliveries</span><strong>{orders.filter((order) => order.status === "DELIVERED").length}</strong></div>
        <div className="metric-card"><span>Cash to collect</span><strong>{formatMoney(activeOrders.filter((order) => order.paymentStatus === "UNPAID").reduce((sum, order) => sum + order.totalCents, 0))}</strong></div>
      </div>
      <section className="dashboard-section">
        <div className="section-heading"><div><p className="eyebrow">Your route</p><h2>Assigned orders</h2></div></div>
        {orders.length === 0 ? <p className="empty-inline">Your next delivery assignment will appear here.</p> : (
          <div className="order-list">
            {orders.map((order) => (
              <article className="order-card compact-order" key={order.id}>
                <div className="order-card-heading">
                  <div><span className="tag">#{order.id.slice(-6).toUpperCase()}</span><h3>{order.merchant.name}</h3><p>Pickup: {order.merchant.address}</p></div>
                  <span className={`status-pill status-${order.status.toLowerCase()}`}>{statusLabel(order.status)}</span>
                </div>
                <div className="delivery-address"><span className="map-pin" aria-hidden="true">⌖</span><div><strong>{order.customer.name}</strong><p>{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ""}, {order.address.city} {order.address.postalCode}</p></div></div>
                <div className="order-items">
                  {order.items.map((item) => <div key={item.id}><span>{item.quantity} × {item.productName}</span><strong>{formatMoney(item.lineTotalCents)}</strong></div>)}
                </div>
                <div className="order-footer"><span>Cash on delivery · {order.paymentStatus === "COLLECTED" ? "Collected" : "Collect on arrival"}</span><strong>{formatMoney(order.totalCents)}</strong></div>
                <div className="action-row">
                  {(driverActions[order.status] ?? []).map((action) => (
                    <form action={transitionOrderAction} key={action.next}>
                      <input type="hidden" name="orderId" value={order.id} />
                      <input type="hidden" name="status" value={action.next} />
                      <button className="button button-dark button-small" type="submit">{action.label}</button>
                    </form>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
