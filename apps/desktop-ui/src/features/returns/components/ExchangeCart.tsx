import InventorySelector from "../../../components/shared/inventoryselector/InventorySelector";
import type { useCart } from "../../sales/hooks/useCart";

import type { InventoryItem } from "../../../components/shared/inventoryselector/useInventorySelector";

type Props = {
  cartHook: ReturnType<typeof useCart>;
  items: InventoryItem[];
  loading: boolean;
};



function ExchangeCart({
  cartHook,
  items,
  loading,
}: Props) {

  const {
  cart,
  addItem,
  increaseQty,
  decreaseQty,
  removeItem,
  totals,
} = cartHook;
 

  return (
    <div className="bg-white border rounded-lg p-5 space-y-5">

      <h2 className="font-semibold">
        Exchange Items
      </h2>

      <InventorySelector
  items={items}
  loading={loading}
  onSelect={addItem}
/>

      {cart.length === 0 ? (

        <div className="text-sm text-gray-500">
          No exchange items selected.
        </div>

      ) : (

        <div className="overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="kg-table kg-table-compact">
            <thead>
              <tr>
                <th>Item</th>
                <th className="!text-center">Qty</th>
                <th className="!text-right">Price</th>
                <th className="!text-right">Total</th>
                <th className="!text-center">Action</th>
              </tr>
            </thead>

            <tbody>
              {cart.map((item) => (
                <tr key={item.inventory_id}>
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

                  <td>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => decreaseQty(item.inventory_id)}
                        className="h-7 w-7 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                      >
                        −
                      </button>
                      <span className="w-6 text-center font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => increaseQty(item.inventory_id)}
                        className="h-7 w-7 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>
                  </td>

                  <td className="text-right tabular-nums text-slate-700">
                    ₹{Number(item.selling_price || 0).toLocaleString("en-IN")}
                  </td>

                  <td className="text-right tabular-nums font-semibold text-slate-900">
                    ₹{Number(item.quantity * item.selling_price).toLocaleString("en-IN")}
                  </td>

                  <td className="text-center">
                    <button
                      type="button"
                      onClick={() => removeItem(item.inventory_id)}
                      className="kg-action-btn kg-action-delete"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      )}

      <div className="flex justify-end">

        <div className="font-semibold">
          Exchange Total : ₹{totals.subtotal}
        </div>

      </div>

    </div>
  );

}

export default ExchangeCart;