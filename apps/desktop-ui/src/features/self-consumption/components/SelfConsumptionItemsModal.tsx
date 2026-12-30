import Modal from "../../../components/ui/modal/Modal";
import Currency from "../../../components/shared/currency/Currency";
import type { InventoryItem } from "../../../components/shared/inventoryselector/useInventorySelector";
import type {
  SelfConsumption,
  SelfConsumptionItem,
} from "../types/selfConsumption";

type Props = {
  open: boolean;
  entry: SelfConsumption | null;
  items: SelfConsumptionItem[];
  inventoryItems: InventoryItem[];
  loading?: boolean;
  onClose: () => void;
};

function SelfConsumptionItemsModal({
  open,
  entry,
  items,
  inventoryItems,
  loading = false,
  onClose,
}: Props) {
  const inventoryMap = new Map(inventoryItems.map((item) => [item.id, item]));

  return (
    <Modal
      isOpen={open}
      title={
        entry
          ? `Self Consumption #${entry.id} Details`
          : "Self Consumption Details"
      }
      onClose={onClose}
    >
      {entry && (
        <div className="space-y-6">
          {/* ENTRY INFO */}
          <div className="grid grid-cols-1 gap-4 rounded-xl bg-gray-50 p-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Date
              </p>
              <p className="mt-1 font-medium text-gray-900">
                {new Date(entry.created_at).toLocaleString()}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Remarks / Reason
              </p>
              <p className="mt-1 font-medium text-gray-900">
                {entry.remarks || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Revenue
              </p>
              <p className="mt-1 inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                ₹0 (Non-Sale)
              </p>
            </div>
          </div>

          {/* ITEMS TABLE */}
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-500">
              Loading items...
            </div>
          ) : items.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">
              No items found for this entry.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="kg-table kg-table-compact">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="!text-center">Qty</th>
                    <th className="!text-right">Unit Cost</th>
                    <th className="!text-right">Total Cost</th>
                  </tr>
                </thead>

                <tbody>
                  {items.map((item) => {
                    const inv = inventoryMap.get(item.inventory_id);
                    const meta = inv
                      ? [inv.brand, inv.size, inv.color]
                          .filter(Boolean)
                          .join(" • ")
                      : "";

                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="font-semibold text-slate-900">
                            {inv
                              ? inv.item_name
                              : `Item #${item.inventory_id}`}
                          </div>
                          {meta && (
                            <div className="mt-0.5 text-xs text-slate-400">
                              {meta}
                            </div>
                          )}
                        </td>

                        <td className="text-center font-medium tabular-nums text-slate-700">
                          {item.quantity}
                        </td>

                        <td className="text-right tabular-nums text-slate-700">
                          <Currency value={item.unit_cost} />
                        </td>

                        <td className="text-right font-semibold tabular-nums text-slate-900">
                          <Currency value={item.total} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TOTAL COST FOOTER */}
          <div className="flex items-center justify-between border-t pt-4">
            <p className="text-xs text-gray-500">
              Cost calculated at purchase price. Stock has been deducted.
            </p>
            <div className="text-right">
              <p className="text-xs font-medium text-gray-500">
                Total Business Cost
              </p>
              <p className="text-2xl font-bold text-indigo-700">
                <Currency value={entry.total_cost} />
              </p>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default SelfConsumptionItemsModal;
