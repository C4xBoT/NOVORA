import type { OrderStatus, Role } from "@prisma/client";

const transitions: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ["ACCEPTED", "REJECTED", "CANCELLED"],
  ACCEPTED: ["PREPARING"],
  PREPARING: ["READY_FOR_PICKUP"],
  READY_FOR_PICKUP: ["PICKED_UP"],
  PICKED_UP: ["OUT_FOR_DELIVERY"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: [],
  REJECTED: [],
  CANCELLED: [],
};

export function canTransitionOrder(
  current: OrderStatus,
  next: OrderStatus,
  role: Role,
) {
  if (!transitions[current].includes(next)) return false;
  if (role === "ADMIN") return true;
  if (role === "MERCHANT") {
    return ["ACCEPTED", "REJECTED", "PREPARING", "READY_FOR_PICKUP"].includes(
      next,
    );
  }
  if (role === "DRIVER") {
    return ["PICKED_UP", "OUT_FOR_DELIVERY", "DELIVERED"].includes(next);
  }
  return role === "CUSTOMER" && next === "CANCELLED";
}

export function canCollectCash(status: OrderStatus) {
  return status === "DELIVERED";
}
