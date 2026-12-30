import { Calendar, Factory, IndianRupee, Package } from "lucide-react";
import Modal from "../../../components/ui/modal/Modal";
import Button from "../../../components/ui/button/Button";
import Currency from "../../../components/shared/currency/Currency";

type PurchaseItem = {
  id?: number;
  purchase_item_id?: number;
  item_name: string;
  brand?: string;
  size?: string;
  color?: string;
  quantity: number;
  unit_cost: number;
  total: number;
};

type PurchaseDetails = {
  id: number;
  supplier_id?: number | null;
  supplier_name?: string | null;
  total: number;
  created_at: string;
};

type Props = {
  open: boolean;
  purchase: PurchaseDetails | null;
  items: PurchaseItem[];
  displayNumber?: number;
  onClose: () => void;
};

function PurchaseItemsModal({
  open,
  purchase,
  items,
  displayNumber,
  onClose,
}: Props) {
  if (!purchase) return null;

  const totalUnits = items.reduce((sum, item) => sum + (item.quantity || 0), 0);

  return (
    <Modal
      isOpen={open}
      title={`Purchase #${displayNumber ?? purchase.id} Details`}
      onClose={onClose}
    >
      <div className="space-y-5">
        {/* TOP METADATA STRIP */}
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 rounded-lg bg-white p-1.5 text-indigo-600 shadow-sm">
              <Factory size={15} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
                Supplier
              </p>
              <p className="mt-0.5 truncate font-semibold text-gray-900">
                {purchase.supplier_name || "Unknown Supplier"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 rounded-lg bg-white p-1.5 text-blue-600 shadow-sm">
              <Calendar size={15} />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
                Date & Time
              </p>
              <p className="mt-0.5 font-semibold text-gray-900">
                {new Date(purchase.created_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
              <p className="text-xs text-gray-500">
                {new Date(purchase.created_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 rounded-lg bg-white p-1.5 text-amber-600 shadow-sm">
              <Package size={15} />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
                Items
              </p>
              <p className="mt-0.5 font-semibold text-gray-900">
                {items.length} {items.length === 1 ? "item" : "items"}
              </p>
              <p className="text-xs text-gray-500">
                Total Qty: {totalUnits}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 rounded-lg bg-white p-1.5 text-emerald-600 shadow-sm">
              <IndianRupee size={15} />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
                Purchase Total
              </p>
              <p className="mt-0.5 text-lg font-bold text-emerald-700">
                <Currency value={purchase.total} />
              </p>
            </div>
          </div>
        </div>

        {/* ITEMS TABLE */}
        <div>
          <h3 className="mb-2.5 text-sm font-semibold text-gray-800">
            Purchased Items (Khareeda Hua Maal)
          </h3>

          <div className="overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="kg-table kg-table-compact">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="!text-center">Qty</th>
                  <th className="!text-right">Purchase Price</th>
                  <th className="!text-right">Total</th>
                </tr>
              </thead>

              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-sm text-gray-400"
                    >
                      No items found.
                    </td>
                  </tr>
                ) : (
                  items.map((item, idx) => (
                    <tr
                      key={item.purchase_item_id ?? item.id ?? idx}
                      className="border-b last:border-b-0 hover:bg-gray-50/70"
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">
                          {item.item_name}
                        </div>
                        <div className="mt-0.5 text-xs text-gray-500">
                          {[item.brand, item.size, item.color]
                            .filter(Boolean)
                            .join(" • ") || "—"}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-center font-medium text-gray-800">
                        {item.quantity}
                      </td>

                      <td className="px-4 py-3 text-right text-gray-700">
                        <Currency value={item.unit_cost} />
                      </td>

                      <td className="px-4 py-3 text-right font-semibold text-gray-900">
                        <Currency value={item.total} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
          <div className="text-xs text-gray-500">
            Total Units: <strong className="text-gray-700">{totalUnits}</strong>
            {" • "}Stock added to inventory
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right">
              <p className="text-xs font-medium text-gray-500">
                Purchase Total
              </p>
              <p className="text-2xl font-bold text-indigo-700">
                <Currency value={purchase.total} />
              </p>
            </div>
            <Button type="button" variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default PurchaseItemsModal;
