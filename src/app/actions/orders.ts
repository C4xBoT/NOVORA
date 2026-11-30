"use server";

import { OrderStatus } from "@prisma/client";
import { z } from "zod";
import { redirect } from "next/navigation";
import { getSession, requireRole } from "@/lib/auth";
import { canCollectCash, canTransitionOrder } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

class OrderInputError extends Error {}

const cartInput = z.array(
  z.object({
    productId: z.string().min(1),
    quantity: z.number().int().min(1).max(50),
  }),
).min(1).max(50);

export async function placeOrderAction(formData: FormData) {
  const session = await requireRole("CUSTOMER");
  let cartValue: unknown;
  try {
    cartValue = JSON.parse(String(formData.get("cart") ?? "null"));
  } catch {
    redirect("/?error=invalid-cart");
  }
  const parsedCart = cartInput.safeParse(cartValue);
  const addressId = String(formData.get("addressId") ?? "");
  if (!parsedCart.success || !addressId) redirect("/?error=invalid-cart");

  const quantities = new Map<string, number>();
  for (const item of parsedCart.data) {
    quantities.set(
      item.productId,
      (quantities.get(item.productId) ?? 0) + item.quantity,
    );
  }
  const cart = [...quantities].map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
  const products = await prisma.product.findMany({
    where: { id: { in: cart.map((item) => item.productId) }, isAvailable: true },
    include: { merchant: true },
  });
  if (products.length !== cart.length) redirect("/?error=unavailable");
  const merchantId = products[0].merchantId;
  if (products.some((product) => product.merchantId !== merchantId || !product.merchant.isActive)) {
    redirect("/?error=single-merchant");
  }
  const address = await prisma.address.findFirst({
    where: { id: addressId, customerId: session.userId },
    select: { id: true },
  });
  if (!address) redirect("/?error=address");

  const productById = new Map(products.map((product) => [product.id, product]));
  const subtotalCents = cart.reduce((total, item) => {
    const product = productById.get(item.productId);
    if (!product || product.stock < item.quantity) return Number.NaN;
    return total + product.priceCents * item.quantity;
  }, 0);
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents < 1) {
    redirect("/?error=stock");
  }
  const merchant = products[0].merchant;

  try {
    await prisma.$transaction(async (tx) => {
      for (const item of cart) {
        const updated = await tx.product.updateMany({
          where: {
            id: item.productId,
            merchantId,
            isAvailable: true,
            stock: { gte: item.quantity },
          },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count !== 1) throw new OrderInputError("Stock changed.");
      }

      const order = await tx.order.create({
        data: {
          customerId: session.userId,
          merchantId,
          addressId,
          subtotalCents,
          deliveryFeeCents: merchant.deliveryFee,
          totalCents: subtotalCents + merchant.deliveryFee,
          items: {
            create: cart.map((item) => {
              const product = productById.get(item.productId)!;
              return {
                productId: product.id,
                productName: product.name,
                unitPriceCents: product.priceCents,
                quantity: item.quantity,
                lineTotalCents: product.priceCents * item.quantity,
              };
            }),
          },
        },
      });
      await tx.orderStatusEvent.create({
        data: { orderId: order.id, actorId: session.userId, status: "PLACED" },
      });
    });
  } catch (error) {
    if (error instanceof OrderInputError) redirect("/?error=stock");
    throw error;
  }
  redirect("/orders");
}

const transitionInput = z.object({
  orderId: z.string().min(1),
  status: z.nativeEnum(OrderStatus),
  note: z.string().max(250).optional(),
});

export async function transitionOrderAction(formData: FormData) {
  const session = await requireRole("MERCHANT", "DRIVER", "ADMIN");
  const parsed = transitionInput.safeParse({
    orderId: formData.get("orderId"),
    status: formData.get("status"),
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) redirect("/?error=invalid-transition");

  const order = await prisma.order.findUnique({
    where: { id: parsed.data.orderId },
    select: { id: true, status: true, merchantId: true, driverId: true },
  });
  if (!order) redirect("/?error=order-not-found");
  if (
    (session.role === "MERCHANT" &&
      (!session.merchantId || session.merchantId !== order.merchantId)) ||
    (session.role === "DRIVER" && session.userId !== order.driverId) ||
    !canTransitionOrder(order.status, parsed.data.status, session.role)
  ) {
    redirect("/?error=forbidden-transition");
  }

  await prisma.$transaction(async (tx) => {
    const changed = await tx.order.updateMany({
      where: { id: order.id, status: order.status },
      data: {
        status: parsed.data.status,
        ...(canCollectCash(parsed.data.status) ? { paymentStatus: "COLLECTED" } : {}),
      },
    });
    if (changed.count !== 1) throw new Error("Order changed during this update. Refresh and retry.");

    if (parsed.data.status === "REJECTED" || parsed.data.status === "CANCELLED") {
      const items = await tx.orderItem.findMany({
        where: { orderId: order.id },
        select: { productId: true, quantity: true },
      });
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    await tx.orderStatusEvent.create({
      data: {
        orderId: order.id,
        actorId: session.userId,
        status: parsed.data.status,
        note: parsed.data.note ?? "",
      },
    });
  });
  redirect(
    session.role === "ADMIN"
      ? "/admin"
      : session.role === "MERCHANT"
        ? "/merchant"
        : "/driver",
  );
}

export async function cancelOrderAction(formData: FormData) {
  const session = await requireRole("CUSTOMER");
  const orderId = String(formData.get("orderId") ?? "");
  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId: session.userId },
    select: { id: true, status: true },
  });
  if (!order || !canTransitionOrder(order.status, "CANCELLED", "CUSTOMER")) {
    redirect("/orders?error=cannot-cancel");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({
        where: { id: order.id, status: "PLACED" },
        data: { status: "CANCELLED" },
      });
      if (changed.count !== 1) throw new OrderInputError("Order is no longer cancellable.");
      const items = await tx.orderItem.findMany({
        where: { orderId: order.id },
        select: { productId: true, quantity: true },
      });
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
      await tx.orderStatusEvent.create({
        data: { orderId: order.id, actorId: session.userId, status: "CANCELLED" },
      });
    });
  } catch (error) {
    if (error instanceof OrderInputError) redirect("/orders?error=cannot-cancel");
    throw error;
  }
  redirect("/orders");
}
