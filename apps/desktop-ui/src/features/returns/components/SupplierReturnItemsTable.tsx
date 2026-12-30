import { useEffect, useState } from "react";

type PurchaseItem = {
  purchase_item_id: number;

  inventory_id: number;

  item_name: string;

  brand?: string;

  size?: string;

  color?: string;

  quantity: number;

  remaining_quantity: number;

  unit_cost: number;
};

type Props = {
  items: PurchaseItem[];

  onChange: (
    items: {
      purchase_item_id: number;
      inventory_id: number;
      quantity: number;
    }[]
  ) => void;
};

function SupplierReturnItemsTable({
  items,
  onChange,
}: Props) {
  const [selected, setSelected] = useState<
    Record<number, number>
  >({});

  useEffect(() => {
    const payload = Object.entries(selected)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const purchaseItem = items.find(
          (i) =>
            i.purchase_item_id === Number(id)
        );

        return {
          purchase_item_id: Number(id),
          inventory_id:
            purchaseItem!.inventory_id,
          quantity: qty,
        };
      });

    onChange(payload);
  }, [selected]);

  function updateQty(
    purchaseItemId: number,
    qty: number
  ) {
    setSelected((prev) => ({
      ...prev,
      [purchaseItemId]: qty,
    }));
  }

  return (
    <div className="kg-table-wrap">

      <table className="kg-table kg-table-compact">

        <thead>

          <tr>
            <th>Item</th>
            <th className="!text-right">Purchased</th>
            <th className="!text-right">Remaining</th>
            <th className="!text-right">Unit Cost</th>
            <th className="!text-center">Return Qty</th>
          </tr>

        </thead>

        <tbody>

          {items.map((item) => (

            <tr key={item.purchase_item_id}>

              <td>

                <div className="font-semibold text-slate-900">
                  {item.item_name}
                </div>

                <div className="text-xs text-slate-400">
                  {[item.brand, item.size, item.color]
                    .filter(Boolean)
                    .join(" • ") || "—"}
                </div>

              </td>

              <td className="text-right tabular-nums text-slate-700">
                {item.quantity}
              </td>

              <td className="text-right tabular-nums font-semibold text-emerald-600">
                {item.remaining_quantity}
              </td>

              <td className="text-right tabular-nums text-slate-700">
                ₹{Number(item.unit_cost || 0).toLocaleString("en-IN")}
              </td>

              <td className="text-center">

                <input
                  type="number"
                  min={0}
                  max={item.remaining_quantity}
                  value={selected[item.purchase_item_id] || ""}
                  onChange={(e) =>
                    updateQty(
                      item.purchase_item_id,
                      Number(e.target.value)
                    )
                  }
                  className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-center text-sm font-medium tabular-nums outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />

              </td>

            </tr>

          ))}

        </tbody>

      </table>

    </div>
  );
}

export default SupplierReturnItemsTable;