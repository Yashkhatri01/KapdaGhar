import { ArrowDownLeft, ArrowUpRight, Phone } from "lucide-react";
import Modal from "../../../components/ui/modal/Modal";
import Button from "../../../components/ui/button/Button";
import Currency from "../../../components/shared/currency/Currency";
import type { CreditAccount, CreditAccountDetails } from "../types/creditAccount";

type Props = {
  open: boolean;
  details: CreditAccountDetails | null;
  loading?: boolean;
  onClose: () => void;
  onReceivePayment: (account: CreditAccount) => void;
};

function CreditLedgerModal({
  open,
  details,
  loading = false,
  onClose,
  onReceivePayment,
}: Props) {
  const customer = details?.customer;
  const account = details?.account;
  const transactions = details?.transactions ?? [];

  return (
    <Modal
      isOpen={open}
      title={
        customer
          ? `Udhari Khata • ${customer.name}`
          : "Udhari Khata"
      }
      onClose={onClose}
    >
      {loading ? (
        <div className="py-12 text-center text-sm text-gray-500">
          Khata load ho raha hai...
        </div>
      ) : !details || !account ? (
        <div className="py-10 text-center text-sm text-gray-500">
          Is customer ka koi Udhari record nahi mila.
        </div>
      ) : (
        <div className="space-y-6">
          {/* ACCOUNT SUMMARY */}
          <div className="rounded-xl bg-gray-50 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {customer?.name}
                </h3>
                {customer?.phone && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
                    <Phone size={12} />
                    {customer.phone}
                  </p>
                )}
              </div>

              {account.balance > 0 && (
                <Button
                  onClick={() =>
                    onReceivePayment({
                      ...account,
                      customer_name: customer?.name,
                      customer_phone: customer?.phone,
                    })
                  }
                >
                  + Payment Receive Karein
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-gray-200 bg-white p-3">
                <p className="text-xs text-gray-500">Kul Udhari (Borrowed)</p>
                <p className="mt-1 text-lg font-bold text-gray-900">
                  <Currency value={account.total_borrowed} />
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                <p className="text-xs text-emerald-700">Kul Jama (Paid)</p>
                <p className="mt-1 text-lg font-bold text-emerald-800">
                  <Currency value={account.total_paid} />
                </p>
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
                <p className="text-xs text-rose-700">Baaki (Bakaya)</p>
                <p className="mt-1 text-lg font-bold text-rose-800">
                  <Currency value={account.balance} />
                </p>
              </div>
            </div>
          </div>

          {/* TRANSACTIONS TABLE */}
          <div>
            <h4 className="mb-3 text-sm font-semibold text-gray-800">
              Ledger History (Saara Len-Den)
            </h4>

            {transactions.length === 0 ? (
              <div className="rounded-xl border border-dashed py-8 text-center text-sm text-gray-400">
                Abhi koi transaction nahi hai.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="kg-table kg-table-compact">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Details / Remarks</th>
                      <th className="!text-right">Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {transactions.map((tx) => {
                      const isPayment = tx.type === "PAYMENT";
                      return (
                        <tr key={tx.id}>
                          <td className="whitespace-nowrap text-xs text-slate-500">
                            {new Date(tx.created_at).toLocaleString()}
                          </td>

                          <td>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                                isPayment
                                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                                  : "bg-rose-50 text-rose-700 ring-rose-200/80"
                              }`}
                            >
                              {isPayment ? (
                                <ArrowDownLeft size={13} />
                              ) : (
                                <ArrowUpRight size={13} />
                              )}
                              {isPayment ? "Jama (Paid)" : "Udhar (Due)"}
                            </span>
                          </td>

                          <td className="text-slate-700">
                            <div>
                              {tx.remarks || (tx.sale_id ? `Sale #${tx.sale_id}` : "—")}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-400">
                              {tx.sale_id ? `Bill #${tx.sale_id}` : "Opening Balance"}
                              {tx.payment_method ? ` • ${tx.payment_method}` : ""}
                            </div>
                          </td>

                          <td
                            className={`whitespace-nowrap text-right font-bold tabular-nums ${
                              isPayment ? "text-emerald-700" : "text-rose-700"
                            }`}
                          >
                            {isPayment ? "− " : "+ "}
                            <Currency value={tx.amount} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default CreditLedgerModal;
