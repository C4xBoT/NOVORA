import { Storefront } from "@/components/storefront";
import { ErrorBanner } from "@/components/error-banner";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [merchants, session, params] = await Promise.all([
    prisma.merchant.findMany({
      where: { isActive: true },
      include: {
        products: {
          where: { isAvailable: true, stock: { gt: 0 } },
          orderBy: { name: "asc" },
        },
      },
      orderBy: { name: "asc" },
    }),
    getSession(),
    searchParams,
  ]);
  const addresses = session?.role === "CUSTOMER"
    ? await prisma.address.findMany({
        where: { customerId: session.userId },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
        select: { id: true, label: true, line1: true, city: true },
      })
    : [];

  return (
    <div className="page-shell">
      <ErrorBanner code={params.error} />
      {session?.role && session.role !== "CUSTOMER" && (
        <div className="notice role-notice">
          You’re signed in as {session.role.toLowerCase()}. Open your <a href={
            session.role === "ADMIN" ? "/admin" : session.role === "MERCHANT" ? "/merchant" : "/driver"
          }>workspace</a> to manage orders.
        </div>
      )}
      <Storefront
        merchants={merchants.map((merchant) => ({
          id: merchant.id,
          name: merchant.name,
          slug: merchant.slug,
          description: merchant.description,
          kind: merchant.kind,
          address: merchant.address,
          deliveryFee: merchant.deliveryFee,
          products: merchant.products.map((product) => ({
            id: product.id,
            name: product.name,
            description: product.description,
            priceCents: product.priceCents,
            stock: product.stock,
          })),
        }))}
        addresses={addresses}
        signedIn={session?.role === "CUSTOMER"}
      />
    </div>
  );
}
