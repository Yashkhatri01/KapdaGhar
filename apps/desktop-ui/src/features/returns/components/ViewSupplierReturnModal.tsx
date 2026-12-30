import Modal from "../../../components/ui/modal/Modal";

type Props = {
  open: boolean;
  data: any;
  onClose: () => void;
};

function ViewSupplierReturnModal({
  open,
  data,
  onClose,
}: Props) {

  if (!data) return null;

  const header = data.header ?? data;

  const items =
    data.items ?? [];

  return (

    <Modal
      isOpen={open}
      title={`Supplier Return #${header.id}`}
      onClose={onClose}
    >

      <div className="space-y-6">

        {/* Header */}

        <div className="grid grid-cols-2 gap-5">

          <div>

            <p className="text-sm text-gray-500">
              Purchase
            </p>

            <p className="font-medium">
              #{header.purchase_id}
            </p>

          </div>

          <div>

            <p className="text-sm text-gray-500">
              Supplier
            </p>

            <p className="font-medium">
              {header.supplier_name}
            </p>

          </div>

          <div>

            <p className="text-sm text-gray-500">
              Date
            </p>

            <p className="font-medium">
              {new Date(
                header.created_at
              ).toLocaleString()}
            </p>

          </div>

          <div>

            <p className="text-sm text-gray-500">
              Total Return Value
            </p>

            <p className="font-semibold text-red-600">
              ₹{header.total}
            </p>

          </div>

        </div>

        {/* Items */}

        <div>

          <h3 className="font-semibold mb-3">
            Returned Items
          </h3>

          <div className="overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="kg-table kg-table-compact">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="!text-right">Qty</th>
                  <th className="!text-right">Unit Cost</th>
                  <th className="!text-right">Total</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item: any, idx: number) => (
                  <tr key={item.id ?? idx}>
                    <td>
                      <div className="font-semibold text-slate-900">
                        {item.item_name}
                      </div>
                      <div className="text-xs text-slate-400">
                        {[item.brand, item.size, item.color]
                          .filter(Boolean)
                          .join(" • ") || "—"}
                      </div>
                    </td>

                    <td className="text-right tabular-nums text-slate-700">
                      {item.quantity}
                    </td>

                    <td className="text-right tabular-nums text-slate-700">
                      ₹{Number(item.unit_cost || 0).toLocaleString("en-IN")}
                    </td>

                    <td className="text-right tabular-nums font-semibold text-slate-900">
                      ₹{Number(item.total || 0).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>

      </div>

    </Modal>

  );

}

export default ViewSupplierReturnModal;