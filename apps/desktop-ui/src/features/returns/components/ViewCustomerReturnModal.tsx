import Modal from "../../../components/ui/modal/Modal";

type Props = {
  open: boolean;
  data: any;
  onClose: () => void;
};

function ViewCustomerReturnModal({
  open,
  data,
  onClose,
}: Props) {

  if (!data) return null;

  const header = data.return ?? data;

  const items =
    data.items ??
    data.return_items ??
    [];

  const exchangeItems =
    data.exchange_items ??
    [];

  return (

    <Modal
      isOpen={open}
      title={`Customer Return #${header.id} • Sale #${header.sale_id}`}
      onClose={onClose}
    >

      <div className="space-y-6">

        {/* BASIC DETAILS */}

        <div className="grid grid-cols-2 gap-5">

          <div>

            <p className="text-sm text-gray-500">
              Sale
            </p>

            <p className="font-medium">
              #{header.sale_id}
            </p>

          </div>

          <div>

            <p className="text-sm text-gray-500">
              Customer
            </p>

            <p className="font-medium">
              {header.customer_name ??
                "Walk-in Customer"}
            </p>

          </div>

          <div>

  <p className="text-sm text-gray-500">
    Return Type
  </p>

  <span
    className={`inline-flex mt-1 px-2 py-1 rounded text-xs font-medium ${
      header.status === "EXCHANGED"
        ? "bg-blue-100 text-blue-700"
        : "bg-green-100 text-green-700"
    }`}
  >
    {header.status === "EXCHANGED"
      ? "Exchange"
      : "Refund"}
  </span>

</div>

          <div>

            <p className="text-sm text-gray-500">
              Amount
            </p>

            <p
              className={`font-semibold ${
                header.status === "EXCHANGED"
                  ? "text-blue-700"
                  : "text-green-700"
              }`}
            >
              ₹{header.total}
            </p>

          </div>

        </div>

        {/* RETURN ITEMS */}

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
                  <th className="!text-right">Price</th>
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
                      ₹{Number(item.unit_price || 0).toLocaleString("en-IN")}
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

        {/* EXCHANGE ITEMS */}

        {header.return_type ===
          "EXCHANGE" && (

          <div>

            <h3 className="font-semibold mb-3">
              Exchange Items
            </h3>

            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="kg-table kg-table-compact">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="!text-right">Qty</th>
                    <th className="!text-right">Price</th>
                    <th className="!text-right">Total</th>
                  </tr>
                </thead>

                <tbody>
                  {exchangeItems.map((item: any, idx: number) => (
                    <tr key={item.id ?? idx}>
                      <td className="font-semibold text-slate-900">
                        {item.item_name}
                      </td>
                      <td className="text-right tabular-nums text-slate-700">
                        {item.quantity}
                      </td>
                      <td className="text-right tabular-nums text-slate-700">
                        ₹{Number(item.selling_price || 0).toLocaleString("en-IN")}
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

        )}

      </div>

    </Modal>

  );

}

export default ViewCustomerReturnModal;