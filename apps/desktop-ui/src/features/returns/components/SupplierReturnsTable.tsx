import { Eye } from "lucide-react";

type Props = {
  returns: any[];
  loading: boolean;
  onView: (id: number) => void;
};

function SupplierReturnsTable({ returns, loading, onView }: Props) {
  if (loading) {
    return (
      <div className="kg-table-wrap p-10 text-center text-sm text-slate-500">
        Loading supplier returns...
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
            <th>Purchase</th>
            <th>Supplier</th>
            <th className="!text-right">Amount</th>
            <th className="!text-center">Action</th>
          </tr>
        </thead>

        <tbody>
          {returns.length === 0 ? (
            <tr>
              <td
                colSpan={6}
                className="py-12 text-center text-sm text-slate-400"
              >
                No supplier returns found.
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

                <td className="font-medium text-slate-700 tabular-nums">
                  Purchase #{r.purchase_id}
                </td>

                <td className="font-medium text-slate-800">
                  {r.supplier_name || "Unknown Supplier"}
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

export default SupplierReturnsTable;
