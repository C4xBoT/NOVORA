"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const assignmentInput = z.object({
  orderId: z.string().min(1),
  driverId: z.string().min(1),
});

export async function assignDriverAction(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const parsed = assignmentInput.safeParse({
    orderId: formData.get("orderId"),
    driverId: formData.get("driverId"),
  });
  if (!parsed.success) redirect("/admin?error=invalid-assignment");
  const driver = await prisma.user.findFirst({
    where: { id: parsed.data.driverId, role: "DRIVER" },
    select: { id: true, name: true },
  });
  if (!driver) redirect("/admin?error=invalid-driver");

  const assigned = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id: parsed.data.orderId, status: "READY_FOR_PICKUP" },
      data: { driverId: driver.id },
    });
    if (updated.count !== 1) return false;
    await tx.orderStatusEvent.create({
      data: {
        orderId: parsed.data.orderId,
        actorId: admin.userId,
        status: "READY_FOR_PICKUP",
        note: `Assigned to ${driver.name}.`,
      },
    });
    return true;
  });
  if (!assigned) redirect("/admin?error=order-not-assignable");
  redirect("/admin");
}

export async function setMerchantAvailabilityAction(formData: FormData) {
  await requireRole("ADMIN");
  const merchantId = String(formData.get("merchantId") ?? "");
  const isActive = formData.get("isActive") === "true";
  const updated = await prisma.merchant.updateMany({
    where: { id: merchantId },
    data: { isActive },
  });
  if (updated.count !== 1) redirect("/admin?error=merchant-not-found");
  redirect("/admin");
}
