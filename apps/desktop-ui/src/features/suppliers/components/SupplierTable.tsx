import { Pencil, Phone, Trash2 } from "lucide-react";
import EmptyState from "../../../components/ui/emptystate/EmptyState";
import type { Supplier } from "../types/supplier";

type Props = {
  suppliers: Supplier[];
  loading: boolean;
  onEdit: (supplier: Supplier) => void;
  onDelete: (supplier: Supplier) => void;
  onAddSupplier: () => void;
};

function SupplierTable({
  suppliers,
  loading,
  onEdit,
  onDelete,
  onAddSupplier,
}: Props) {
  if (loading) {
    return (
      <div className="kg-table-wrap p-10 text-center text-sm text-slate-500">
        Loading suppliers...
      </div>
    );
  }

  if (!suppliers.length) {
    return (
      <EmptyState
        title="No Suppliers"
        description="Add your first supplier to get started."
        actionLabel="Add Supplier"
        onAction={onAddSupplier}
      />
    );
  }

  return (
    <div className="kg-table-wrap">
      <table className="kg-table">
        <thead>
          <tr>
            <th>Supplier</th>
            <th>Phone</th>
            <th>Address</th>
            <th className="!text-center">Actions</th>
          </tr>
        </thead>

        <tbody>
          {suppliers.map((supplier) => (
            <tr key={supplier.id}>
              <td>
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700">
                    {supplier.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">
                      {supplier.name}
                    </p>
                    <p className="text-xs text-slate-400">Business Supplier</p>
                  </div>
                </div>
              </td>

              <td>
                {supplier.phone ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/80 tabular-nums">
                    <Phone size={12} />
                    {supplier.phone}
                  </span>
                ) : (
                  <span className="text-slate-300">—</span>
                )}
              </td>

              <td className="max-w-xs">
                {supplier.address ? (
                  <span
                    className="block truncate text-slate-600"
                    title={supplier.address}
                  >
                    {supplier.address}
                  </span>
                ) : (
                  <span className="text-slate-300">—</span>
                )}
              </td>

              <td>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(supplier)}
                    className="kg-action-btn kg-action-view"
                  >
                    <Pencil size={13} />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(supplier)}
                    className="kg-action-btn kg-action-delete"
                  >
                    <Trash2 size={13} />
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SupplierTable;
