import { useMemo, useState } from "react";
import type { InventoryItem } from "../../../components/shared/inventoryselector/useInventorySelector";
import { createSelfConsumption } from "../api/selfConsumptionApi";
import type { SelfConsumptionCartItem } from "../types/selfConsumption";

export type AddItemResult =
  | { ok: true }
  | { ok: false; reason: "out_of_stock" | "exceeds_stock" };

export function useSelfConsumptionCart() {
  const [cart, setCart] = useState<SelfConsumptionCartItem[]>([]);
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function addItem(item: InventoryItem): AddItemResult {
    if (item.stock <= 0) {
      return { ok: false, reason: "out_of_stock" };
    }

    const existing = cart.find((i) => i.inventory_id === item.id);
    if (existing && existing.quantity >= item.stock) {
      return { ok: false, reason: "exceeds_stock" };
    }

    setCart((prev) => {
      const found = prev.find((i) => i.inventory_id === item.id);
      if (found) {
        return prev.map((i) =>
          i.inventory_id === item.id
            ? {
                ...i,
                stock: item.stock,
                unit_cost: item.purchase_price,
                quantity: Math.min(i.quantity + 1, item.stock),
              }
            : i
        );
      }

      return [
        ...prev,
        {
          inventory_id: item.id,
          item_name: item.item_name,
          brand: item.brand,
          category: item.category,
          size: item.size,
          color: item.color,
          stock: item.stock,
          unit_cost: item.purchase_price,
          quantity: 1,
        },
      ];
    });

    return { ok: true };
  }

  function increaseQty(inventoryId: number): AddItemResult {
    const existing = cart.find((i) => i.inventory_id === inventoryId);
    if (existing && existing.quantity >= existing.stock) {
      return { ok: false, reason: "exceeds_stock" };
    }

    setCart((prev) =>
      prev.map((i) =>
        i.inventory_id === inventoryId
          ? { ...i, quantity: Math.min(i.quantity + 1, i.stock) }
          : i
      )
    );

    return { ok: true };
  }

  function decreaseQty(inventoryId: number) {
    setCart((prev) =>
      prev
        .map((i) =>
          i.inventory_id === inventoryId
            ? { ...i, quantity: i.quantity - 1 }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  }

  function removeItem(inventoryId: number) {
    setCart((prev) => prev.filter((i) => i.inventory_id !== inventoryId));
  }

  function clearCart() {
    setCart([]);
    setRemarks("");
  }

  const totals = useMemo(() => {
    const totalQty = cart.reduce((sum, i) => sum + i.quantity, 0);
    const totalCost = cart.reduce(
      (sum, i) => sum + i.quantity * i.unit_cost,
      0
    );

    return { totalQty, totalCost };
  }, [cart]);

  async function submit() {
    if (submitting) return null;

    if (cart.length === 0) {
      throw new Error("Kam se kam ek item select karein.");
    }

    setSubmitting(true);
    try {
      const trimmedRemarks = remarks.trim();
      const response = await createSelfConsumption({
        remarks: trimmedRemarks || null,
        items: cart.map((i) => ({
          inventory_id: i.inventory_id,
          quantity: i.quantity,
        })),
      });

      setCart([]);
      setRemarks("");
      return response;
    } finally {
      setSubmitting(false);
    }
  }

  return {
    cart,
    remarks,
    setRemarks,
    addItem,
    increaseQty,
    decreaseQty,
    removeItem,
    clearCart,
    totals,
    submit,
    submitting,
  };
}
