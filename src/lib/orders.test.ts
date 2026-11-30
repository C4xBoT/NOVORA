import { describe, expect, it } from "vitest";
import { canCollectCash, canTransitionOrder } from "./orders";

describe("order workflow", () => {
  it("allows only the next state for each operational role", () => {
    expect(canTransitionOrder("PLACED", "ACCEPTED", "MERCHANT")).toBe(true);
    expect(canTransitionOrder("ACCEPTED", "PREPARING", "MERCHANT")).toBe(true);
    expect(canTransitionOrder("READY_FOR_PICKUP", "PICKED_UP", "DRIVER")).toBe(true);
    expect(canTransitionOrder("OUT_FOR_DELIVERY", "DELIVERED", "DRIVER")).toBe(true);
    expect(canTransitionOrder("PLACED", "DELIVERED", "ADMIN")).toBe(false);
    expect(canTransitionOrder("PLACED", "PREPARING", "MERCHANT")).toBe(false);
    expect(canTransitionOrder("OUT_FOR_DELIVERY", "DELIVERED", "MERCHANT")).toBe(false);
    expect(canTransitionOrder("READY_FOR_PICKUP", "PICKED_UP", "CUSTOMER")).toBe(false);
  });

  it("only collects cash when an order is delivered", () => {
    expect(canCollectCash("DELIVERED")).toBe(true);
    expect(canCollectCash("OUT_FOR_DELIVERY")).toBe(false);
    expect(canCollectCash("CANCELLED")).toBe(false);
  });
});
