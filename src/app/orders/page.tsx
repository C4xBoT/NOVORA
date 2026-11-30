import { redirect } from "next/navigation";
import { cancelOrderAction } from "@/app/actions/orders";
import { ErrorBanner } from "@/components/error-banner";
import { requireRole } from "@/lib/auth";
import { formatMoney, statusLabel } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const progress = ["PLACED", "ACCEPTED", "PREPARING", "READY_FOR_PICKUP", "PICKED_UP", "OUT_FOR_DELIVERY", "DELIVERED"];

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireRole("CUSTOMER");
  const params = await searchParams;
  const orders = await prisma.order.findMany({
    where: { customerId: session.userId },
    include: {
      merchant: true,
      address: true,
      items: true,
      statusEvents: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div><p className="eyebrow">Your NOVORA</p><h1>Order history</h1><p>Follow every order from the kitchen to your door.</p></div>
        <a className="button button-dark" href="/">Browse shops</a>
      </div>
      <ErrorBanner code={params.error} />
      {orders.length === 0 ? (
        <section className="empty-state"><div className="empty-basket">⌑</div><h2>No orders yet</h2><p>Your next neighborhood favorite is waiting.</p><a className="button button-dark" href="/">Explore local shops</a></section>
      ) : (
        <div className="order-list">
          {orders.map((order) => {
            const activeIndex = progress.indexOf(order.status);
            return (
              <article className="order-card" key={order.id}>
                <div className="order-card-heading">
                  <div><span className="tag">{order.merchant.kind === "FOOD" ? "Kitchen" : "Grocery"}</span><h2>{order.merchant.name}</h2><p>Placed {order.createdAt.toLocaleString()}</p></div>
                  <span className={`status-pill status-${order.status.toLowerCase()}`}>{statusLabel(order.status)}</span>
                </div>
                {activeIndex >= 0 ? (
                  <ol className="progress-track" aria-label="Order progress">
                    {progress.map((status, index) => (
                      <li className={index <= activeIndex ? "is-complete" : ""} key={status}>
                        <span className="progress-dot">{index < activeIndex ? "✓" : index + 1}</span><small>{statusLabel(status)}</small>
                      </li>
                    ))}
                  </ol>
                ) : <p className="notice">This order was {order.status.toLowerCase()}.</p>}
                <div className="order-items">
                  {order.items.map((item) => <div key={item.id}><span>{item.quantity} × {item.productName}</span><strong>{formatMoney(item.lineTotalCents)}</strong></div>)}
                </div>
                <div className="order-footer">
                  <span>{order.address.line1}, {order.address.city} · Cash on delivery</span>
                  <strong>Total {formatMoney(order.totalCents)}{order.paymentStatus === "COLLECTED" ? " · Paid" : " · Unpaid"}</strong>
                </div>
                {order.status === "PLACED" && (
                  <form action={cancelOrderAction} className="inline-form">
                    <input type="hidden" name="orderId" value={order.id} />
                    <button className="text-button text-danger" type="submit">Cancel order</button>
                  </form>
                )}
                {order.statusEvents.length > 1 && <p className="muted small">Last update {order.statusEvents.at(-1)?.createdAt.toLocaleString()}</p>}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
