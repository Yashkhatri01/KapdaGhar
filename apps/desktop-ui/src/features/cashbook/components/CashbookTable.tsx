import { ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import type { CashbookEntry } from "../api/cashbookApi";

type Props = {
  entries: CashbookEntry[];
  loading: boolean;
};

function CashbookTable({ entries, loading }: Props) {
  if (loading) {
    return (
      <div className="kg-table-wrap p-10 text-center text-sm text-slate-500">
        Loading cashbook...
      </div>
    );
  }

  function getSource(entry: CashbookEntry) {
    switch (entry.reference_type) {
      case "sales":
        return `Sale #${entry.reference_id}`;
      case "purchases":
        return `Purchase #${entry.reference_id}`;
      case "customer_returns":
        return `Customer Return #${entry.reference_id}`;
      case "supplier_returns":
        return `Supplier Return #${entry.reference_id}`;
      case "credit_payments":
        return `Udhari Jama #${entry.reference_id}`;
      default:
        return "—";
    }
  }

  return (
    <div className="kg-table-wrap">
      <table className="kg-table">
        <thead>
          <tr>
            <th>Date & Time</th>
            <th>Type</th>
            <th>Source</th>
            <th>Description</th>
            <th className="!text-right">Amount</th>
          </tr>
        </thead>

        <tbody>
          {entries.length === 0 ? (
            <tr>
              <td
                colSpan={5}
                className="py-12 text-center text-sm text-slate-400"
              >
                No transactions found.
              </td>
            </tr>
          ) : (
            entries.map((entry) => {
              const isIncome = entry.transaction_type === "INCOME";

              return (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap">
                    <div className="font-medium text-slate-800">
                      {new Date(entry.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                    <div className="text-xs text-slate-400">
                      {new Date(entry.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </td>

                  <td>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                        isIncome
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                          : "bg-rose-50 text-rose-700 ring-rose-200/80"
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownCircle size={13} />
                      ) : (
                        <ArrowUpCircle size={13} />
                      )}
                      {isIncome ? "Income" : "Expense"}
                    </span>
                  </td>

                  <td>
                    <span className="kg-id-badge">{getSource(entry)}</span>
                  </td>

                  <td className="max-w-md text-slate-600">
                    {entry.description || "—"}
                  </td>

                  <td
                    className={`whitespace-nowrap text-right font-semibold tabular-nums ${
                      isIncome ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {isIncome ? "+" : "−"}₹
                    {Number(entry.amount || 0).toLocaleString("en-IN")}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

export default CashbookTable;
