"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const productInput = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(300),
  price: z.coerce.number().positive().max(10000),
  stock: z.coerce.number().int().min(0).max(10000),
});

export async function createProductAction(formData: FormData) {
  const session = await requireRole("MERCHANT");
  if (!session.merchantId) redirect("/?error=merchant-not-found");
  const parsed = productInput.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    price: formData.get("price"),
    stock: formData.get("stock"),
  });
  if (!parsed.success) redirect("/merchant?error=invalid-product");

  await prisma.product.create({
    data: {
      merchantId: session.merchantId,
      name: parsed.data.name,
      description: parsed.data.description,
      priceCents: Math.round(parsed.data.price * 100),
      stock: parsed.data.stock,
    },
  });
  redirect("/merchant");
}

export async function updateProductAction(formData: FormData) {
  const session = await requireRole("MERCHANT");
  if (!session.merchantId) redirect("/?error=merchant-not-found");
  const productId = String(formData.get("productId") ?? "");
  const parsed = productInput.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    price: formData.get("price"),
    stock: formData.get("stock"),
  });
  if (!parsed.success) redirect("/merchant?error=invalid-product");

  const updated = await prisma.product.updateMany({
    where: { id: productId, merchantId: session.merchantId },
    data: {
      name: parsed.data.name,
      description: parsed.data.description,
      priceCents: Math.round(parsed.data.price * 100),
      stock: parsed.data.stock,
      isAvailable: formData.get("isAvailable") === "on",
    },
  });
  if (updated.count !== 1) redirect("/merchant?error=product-not-found");
  redirect("/merchant");
}
