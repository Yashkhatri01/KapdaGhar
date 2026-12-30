import { Pencil, Phone, Trash2 } from "lucide-react";
import type { Customer } from "../types/customer";

type Props = {
  customers: Customer[];
  loading: boolean;
  onEdit: (customer: Customer) => void;
  onDelete?: (id: number) => void;
};

function CustomerTable({ customers, loading, onEdit, onDelete }: Props) {
  if (loading) {
    return (
      <div className="kg-table-wrap p-10 text-center text-sm text-slate-500">
        Loading customers...
      </div>
    );
  }

  if (!customers.length) {
    return (
      <div className="kg-table-wrap p-10 text-center text-sm text-slate-400">
        No customers found
      </div>
    );
  }

  return (
    <div className="kg-table-wrap">
      <table className="kg-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Phone</th>
            <th>Added On</th>
            <th className="!text-center">Actions</th>
          </tr>
        </thead>

        <tbody>
          {customers.map((customer) => (
            <tr key={customer.id}>
              <td>
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                    {customer.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">
                      {customer.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      Registered Customer
                    </p>
                  </div>
                </div>
              </td>

              <td>
                {customer.phone ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/80 tabular-nums">
                    <Phone size={12} />
                    {customer.phone}
                  </span>
                ) : (
                  <span className="text-slate-300">—</span>
                )}
              </td>

              <td className="whitespace-nowrap text-slate-500">
                {new Date(customer.created_at).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </td>

              <td>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(customer)}
                    className="kg-action-btn kg-action-view"
                  >
                    <Pencil size={13} />
                    Edit
                  </button>

                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(customer.id)}
                      className="kg-action-btn kg-action-delete"
                    >
                      <Trash2 size={13} />
                      Delete
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default CustomerTable;
