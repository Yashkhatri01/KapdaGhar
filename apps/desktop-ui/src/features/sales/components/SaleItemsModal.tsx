import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Package,
  User,
  Wallet,
} from "lucide-react";

import Modal from "../../../components/ui/modal/Modal";
import Button from "../../../components/ui/button/Button";
import Currency from "../../../components/shared/currency/Currency";
import { getCreditAccountDetails } from "../../credit-accounts/api/creditAccountApi";

type SaleItem = {
  id?: number;
  sale_item_id?: number;
  item_name: string;
  brand?: string;
  size?: string;
  color?: string;
  quantity: number;
  selling_price: number;
  discount?: number;
  total: number;
};

type SaleDetails = {
  id: number;
  customer_id?: number | null;
  customer_name?: string | null;
  subtotal?: number;
  discount?: number;
  tax?: number;
  grand_total: number;
  payment_method: string;
  payment_status?: string;
  paid_amount?: number;
  due_amount?: number;
  paid_method?: string | null;
  created_at: string;
};

type Props = {
  open: boolean;
  sale: SaleDetails | null;
  items: SaleItem[];
  displayNumber?: number;
  onClose: () => void;
};

function SaleItemsModal({ open, sale, items, displayNumber, onClose }: Props) {
  const navigate = useNavigate();
  const [balanceState, setBalanceState] = useState<{
    key: string;
    balance: number | null;
    totalPaid: number | null;
  } | null>(null);

  const isCreditSale =
    sale?.payment_method === "CREDIT" || sale?.payment_method === "UDHARI";
  const requestKey =
    open && isCreditSale && sale?.customer_id
      ? `${sale.id}-${sale.customer_id}`
      : null;

  useEffect(() => {
    if (!requestKey || !sale?.customer_id) {
      return;
    }

    let active = true;
    getCreditAccountDetails(sale.customer_id)
      .then((res) => {
        if (!active) return;
        setBalanceState({
          key: requestKey,
          balance: res?.account ? res.account.balance : null,
          totalPaid: res?.account ? res.account.total_paid : null,
        });
      })
      .catch(() => {
        if (!active) return;
        setBalanceState({
          key: requestKey,
          balance: null,
          totalPaid: null,
        });
      });

    return () => {
      active = false;
    };
  }, [requestKey, sale?.customer_id]);

  const loadingBalance = requestKey !== null && balanceState?.key !== requestKey;
  const customerBalance =
    balanceState?.key === requestKey ? balanceState.balance : null;
  const customerTotalPaid =
    balanceState?.key === requestKey ? balanceState.totalPaid : null;

  // Reset state cleanly whenever modal closes/reopens via key-free conditional render below
  if (!sale) return null;

  const totalUnits = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
  const grandTotal = Number(sale.grand_total || 0);
  const dueAtSale = isCreditSale ? Number(sale.due_amount ?? 0) : 0;
  const paidAtSale = isCreditSale
    ? Number(sale.paid_amount ?? Math.max(0, grandTotal - dueAtSale))
    : grandTotal;
  const paidPercent =
    grandTotal > 0 ? Math.min(100, Math.round((paidAtSale / grandTotal) * 100)) : 0;

  const isLegacyUnlinked =
    isCreditSale && dueAtSale === 0 && sale.payment_status !== "PAID";

  const paymentStatusBadge = (() => {
    if (!isCreditSale || sale.payment_status === "PAID") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 size={12} />
          Paid
        </span>
      );
    }
    if (sale.payment_status === "PARTIAL") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
          <Clock size={12} />
          Partial (Aadha Mila)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
        <Clock size={12} />
        Unpaid (Poora Bakaya)
      </span>
    );
  })();

  const paymentMethodLabel = isCreditSale
    ? "Udhari (Pay Later)"
    : sale.payment_method;

  return (
    <Modal
      isOpen={open}
      title={`Sale #${displayNumber ?? sale.id} Details`}
      onClose={onClose}
    >
      <div className="space-y-5">
        {/* TOP METADATA STRIP */}
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 rounded-lg bg-white p-1.5 text-indigo-600 shadow-sm">
              <User size={15} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
                Customer
              </p>
              <p className="mt-0.5 truncate font-semibold text-gray-900">
                {sale.customer_name || "Walk-in Customer"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 rounded-lg bg-white p-1.5 text-emerald-600 shadow-sm">
              <Wallet size={15} />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
                Payment
              </p>
              <p className="mt-0.5 font-semibold text-gray-900">
                {paymentMethodLabel}
              </p>
              <div className="mt-1">{paymentStatusBadge}</div>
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
                {new Date(sale.created_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
              <p className="text-xs text-gray-500">
                {new Date(sale.created_at).toLocaleTimeString([], {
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
        </div>

        {/* BAKAYA / CREDIT PAYMENT BREAKDOWN */}
        {isCreditSale && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-amber-900">
                📒 Udhari / Payment Breakdown (Is Bill ka Hisaab)
              </h3>
              {sale.paid_method && paidAtSale > 0 && (
                <span className="rounded-full bg-white border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  Upfront Mode: {sale.paid_method}
                </span>
              )}
            </div>

            {isLegacyUnlinked ? (
              <div className="rounded-lg border border-amber-300 bg-white px-3.5 py-2.5 text-xs text-amber-900">
                Ye purani Udhari sale credit khata setup se pehle save hui thi, isliye iska alag bakaya record link nahi hai. Ise Sales History se delete karke dobara enter kar sakte hain.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-gray-200 bg-white p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
                      Bill Total
                    </p>
                    <p className="mt-1 text-xl font-bold text-gray-900">
                      <Currency value={grandTotal} />
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700">
                      Kitna Mil Gaya (At Sale)
                    </p>
                    <p className="mt-1 text-xl font-bold text-emerald-800">
                      <Currency value={paidAtSale} />
                    </p>
                    {paidAtSale > 0 && sale.paid_method && (
                      <p className="mt-0.5 text-[11px] text-emerald-700">
                        Received via {sale.paid_method}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-rose-700">
                      Lena Baaki (At Sale)
                    </p>
                    <p className="mt-1 text-xl font-bold text-rose-800">
                      <Currency value={dueAtSale} />
                    </p>
                    <p className="mt-0.5 text-[11px] text-rose-700">
                      Added to customer bakaya
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px] font-medium text-gray-600">
                    <span>Paid at sale: {paidPercent}%</span>
                    <span>Pending at sale: {100 - paidPercent}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-rose-200">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${paidPercent}%` }}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Live customer account balance */}
            {sale.customer_id && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white px-4 py-3 text-sm">
                {loadingBalance ? (
                  <span className="text-xs text-gray-500">
                    Customer ka current bakaya check ho raha hai...
                  </span>
                ) : customerBalance !== null ? (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <div>
                      <span className="text-xs text-gray-500">
                        Abhi Total Bakaya ({sale.customer_name}):{" "}
                      </span>
                      <span
                        className={`font-bold ${
                          customerBalance > 0
                            ? "text-rose-700"
                            : "text-emerald-700"
                        }`}
                      >
                        {customerBalance > 0 ? (
                          <Currency value={customerBalance} />
                        ) : (
                          "Clear (₹0)"
                        )}
                      </span>
                    </div>
                    {customerTotalPaid !== null && customerTotalPaid > 0 && (
                      <span className="text-xs text-emerald-700">
                        • Khata me Kul Jama:{" "}
                        <Currency value={customerTotalPaid} />
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-gray-500">
                    Is customer ka active Udhari khata nahi mila.
                  </span>
                )}

                <Button
                  type="button"
                  variant="secondary"
                  rightIcon={<ArrowRight size={14} />}
                  onClick={() => {
                    onClose();
                    navigate("/credit-accounts");
                  }}
                  className="!py-1.5 !px-3 !text-xs"
                >
                  Open Udhari Khata
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ITEMS TABLE */}
        <div>
          <h3 className="mb-2.5 text-sm font-semibold text-gray-800">
            Sold Items
          </h3>

          <div className="overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="kg-table kg-table-compact">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="!text-center">Qty</th>
                  <th className="!text-right">Rate</th>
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
                      key={item.sale_item_id ?? item.id ?? idx}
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
                        <Currency value={item.selling_price} />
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

        {/* TOTALS FOOTER */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-t pt-4">
          <div className="space-y-1 text-xs text-gray-500">
            {sale.subtotal !== undefined && sale.subtotal !== grandTotal && (
              <div>
                Subtotal: <Currency value={sale.subtotal} />
              </div>
            )}
            {(sale.discount ?? 0) > 0 && (
              <div className="text-emerald-700">
                Discount: −<Currency value={sale.discount ?? 0} />
              </div>
            )}
            {(sale.tax ?? 0) > 0 && (
              <div>
                Tax: +<Currency value={sale.tax ?? 0} />
              </div>
            )}
            <div>
              Total Units: <strong className="text-gray-700">{totalUnits}</strong>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right">
              <p className="text-xs font-medium text-gray-500">Grand Total</p>
              <p className="text-2xl font-bold text-emerald-700">
                <Currency value={grandTotal} />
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

export default SaleItemsModal;
