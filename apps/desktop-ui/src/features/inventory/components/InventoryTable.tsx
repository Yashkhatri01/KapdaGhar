import { AlertTriangle, Pencil, Trash2 } from "lucide-react";
import type { Inventory } from "../types/inventory";
import Currency from "../../../components/shared/currency/Currency";

type Props = {
  items: Inventory[];
  loading: boolean;
  onEditStock: (item: Inventory) => void;
  onDelete?: (id: number) => void;
};

function InventoryTable({ items, loading, onEditStock, onDelete }: Props) {
  if (loading) {
    return (
      <div className="kg-table-wrap p-10 text-center text-sm text-slate-500">
        Loading inventory...
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="kg-table-wrap p-10 text-center text-sm text-slate-400">
        No inventory items found
      </div>
    );
  }

  return (
    <div className="kg-table-wrap">
      <table className="kg-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Category</th>
            <th>Brand</th>
            <th className="!text-center">Stock</th>
            <th className="!text-right">Purchase</th>
            <th className="!text-right">Selling</th>
            <th className="!text-center">Actions</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item) => {
            const lowStock = item.stock <= (item.min_stock ?? 0);
            const variantMeta = [item.size, item.color]
              .filter(Boolean)
              .join(" • ");

            return (
              <tr key={item.id}>
                <td>
                  <div className="flex items-center gap-2">
                    {lowStock && (
                      <AlertTriangle
                        size={15}
                        className="shrink-0 text-amber-500"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900">
                        {item.item_name}
                      </div>
                      {variantMeta && (
                        <div className="text-xs text-slate-400">
                          {variantMeta}
                        </div>
                      )}
                    </div>
                  </div>
                </td>

                <td>
                  {item.category ? (
                    <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {item.category}
                    </span>
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>

                <td className="text-slate-600">{item.brand || "—"}</td>

                <td className="text-center">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset ${
                      item.stock === 0
                        ? "bg-rose-50 text-rose-700 ring-rose-200/80"
                        : lowStock
                        ? "bg-amber-50 text-amber-700 ring-amber-200/80"
                        : "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                    }`}
                  >
                    {item.stock}
                  </span>
                </td>

                <td className="text-right font-medium text-slate-600 tabular-nums">
                  <Currency value={item.purchase_price} />
                </td>

                <td className="text-right font-semibold text-slate-900 tabular-nums">
                  <Currency value={item.selling_price} />
                </td>

                <td>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditStock(item)}
                      className="kg-action-btn kg-action-view"
                    >
                      <Pencil size={13} />
                      Edit
                    </button>

                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        className="kg-action-btn kg-action-delete"
                      >
                        <Trash2 size={13} />
                        Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default InventoryTable;
