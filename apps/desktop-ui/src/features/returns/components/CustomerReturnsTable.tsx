import { Eye } from "lucide-react";

type Props = {
  returns: any[];
  loading: boolean;
  onView: (id: number) => void;
};

function CustomerReturnsTable({ returns, loading, onView }: Props) {
  if (loading) {
    return (
      <div className="kg-table-wrap p-10 text-center text-sm text-slate-500">
        Loading customer returns...
      </div>
    );
  }

  return (
    <div className="kg-table-wrap">
      <table className="kg-table">
        <thead>
          <tr>
            <th>Return #</th>
            <th>Date</th>
            <th>Sale</th>
            <th>Customer</th>
            <th>Status</th>
            <th className="!text-right">Amount</th>
            <th className="!text-center">Action</th>
          </tr>
        </thead>

        <tbody>
          {returns.length === 0 ? (
            <tr>
              <td
                colSpan={7}
                className="py-12 text-center text-sm text-slate-400"
              >
                No customer returns found.
              </td>
            </tr>
          ) : (
            returns.map((r) => (
              <tr key={r.id}>
                <td>
                  <span className="kg-id-badge">#{r.id}</span>
                </td>

                <td className="whitespace-nowrap text-slate-500">
                  {new Date(r.created_at).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>

                <td>
                  <span className="font-medium text-slate-700 tabular-nums">
                    Sale #{r.sale_id}
                  </span>
                </td>

                <td>
                  {r.customer_name ? (
                    <span className="font-medium text-slate-800">
                      {r.customer_name}
                    </span>
                  ) : (
                    <span className="text-slate-400">Walk-in Customer</span>
                  )}
                </td>

                <td>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                      r.status === "EXCHANGED"
                        ? "bg-blue-50 text-blue-700 ring-blue-200/80"
                        : "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                    }`}
                  >
                    {r.status === "EXCHANGED" ? "Exchange" : "Refund"}
                  </span>
                </td>

                <td className="text-right font-semibold text-slate-900 tabular-nums">
                  ₹{Number(r.total || 0).toLocaleString("en-IN")}
                </td>

                <td>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => onView(r.id)}
                      className="kg-action-btn kg-action-view"
                    >
                      <Eye size={13} />
                      View
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default CustomerReturnsTable;
