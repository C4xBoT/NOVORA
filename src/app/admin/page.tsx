import { assignDriverAction, setMerchantAvailabilityAction } from "@/app/actions/admin";
import { ErrorBanner } from "@/components/error-banner";
import { requireRole } from "@/lib/auth";
import { formatMoney, statusLabel } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const [merchants, orders, drivers, params] = await Promise.all([
    prisma.merchant.findMany({
      include: { owner: true, _count: { select: { products: true, orders: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.order.findMany({
      include: { merchant: true, customer: true, address: true, driver: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.user.findMany({ where: { role: "DRIVER" }, orderBy: { name: "asc" } }),
    searchParams,
  ]);

  const placedOrders = orders.filter((order) => order.status === "PLACED").length;
  const activeDeliveries = orders.filter((order) =>
    ["PICKED_UP", "OUT_FOR_DELIVERY"].includes(order.status),
  ).length;
  const needsDriver = orders.filter((order) => order.status === "READY_FOR_PICKUP");

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div><p className="eyebrow">Operations</p><h1>Admin dashboard</h1><p>Keep local shops and deliveries moving smoothly.</p></div>
        <span className="admin-badge">ADMIN</span>
      </div>
      <ErrorBanner code={params.error} />
      <div className="metric-grid">
        <div className="metric-card"><span>Shops</span><strong>{merchants.length}</strong><small>{merchants.filter((merchant) => merchant.isActive).length} currently active</small></div>
        <div className="metric-card"><span>New orders</span><strong>{placedOrders}</strong><small>Waiting for merchant response</small></div>
        <div className="metric-card"><span>Active deliveries</span><strong>{activeDeliveries}</strong><small>Picked up or on the way</small></div>
        <div className="metric-card"><span>Ready for a driver</span><strong>{needsDriver.length}</strong><small>Manual assignment needed</small></div>
      </div>

      <section className="dashboard-section">
        <div className="section-heading"><div><p className="eyebrow">Marketplace</p><h2>Merchant directory</h2></div></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Shop</th><th>Owner</th><th>Type</th><th>Orders</th><th>Availability</th><th>Action</th></tr></thead>
            <tbody>
              {merchants.map((merchant) => (
                <tr key={merchant.id}>
                  <td><strong>{merchant.name}</strong><small>{merchant._count.products} catalog items</small></td>
                  <td>{merchant.owner.name}<small>{merchant.owner.email}</small></td>
                  <td>{merchant.kind === "FOOD" ? "Food" : "Grocery"}</td>
                  <td>{merchant._count.orders}</td>
                  <td><span className={`status-pill ${merchant.isActive ? "status-delivered" : "status-rejected"}`}>{merchant.isActive ? "Active" : "Paused"}</span></td>
                  <td>
                    <form action={setMerchantAvailabilityAction}>
                      <input type="hidden" name="merchantId" value={merchant.id} />
                      <input type="hidden" name="isActive" value={String(!merchant.isActive)} />
                      <button className="text-button" type="submit">{merchant.isActive ? "Pause shop" : "Activate shop"}</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-heading"><div><p className="eyebrow">Dispatch</p><h2>Ready for pickup</h2></div></div>
        {needsDriver.length === 0 ? <p className="empty-inline">No orders are waiting for driver assignment.</p> : (
          <div className="dispatch-list">
            {needsDriver.map((order) => (
              <article className="dispatch-card" key={order.id}>
                <div><span className="tag">#{order.id.slice(-6).toUpperCase()}</span><h3>{order.merchant.name}</h3><p>{order.customer.name} · {order.address.line1}, {order.address.city}</p></div>
                <strong>{formatMoney(order.totalCents)}</strong>
                <form action={assignDriverAction}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <label className="sr-only" htmlFor={`driver-${order.id}`}>Assign driver</label>
                  <select id={`driver-${order.id}`} name="driverId" required defaultValue=""><option value="" disabled>Choose driver</option>{drivers.map((driver) => <option value={driver.id} key={driver.id}>{driver.name}</option>)}</select>
                  <button className="button button-dark button-small" type="submit">Assign</button>
                </form>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="dashboard-section">
        <div className="section-heading"><div><p className="eyebrow">Live activity</p><h2>Recent orders</h2></div></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Customer</th><th>Merchant</th><th>Status</th><th>Driver</th><th>Total</th></tr></thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>#{order.id.slice(-6).toUpperCase()}<small>{order.createdAt.toLocaleString()}</small></td>
                  <td>{order.customer.name}</td>
                  <td>{order.merchant.name}</td>
                  <td><span className={`status-pill status-${order.status.toLowerCase()}`}>{statusLabel(order.status)}</span></td>
                  <td>{order.driver?.name ?? "—"}</td>
                  <td>{formatMoney(order.totalCents)}</td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan={6}>No orders yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
