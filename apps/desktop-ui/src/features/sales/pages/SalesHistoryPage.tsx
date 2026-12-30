import { useEffect, useMemo, useState } from "react";
import PageHeader from "../../../components/shared/pageheader/PageHeader";
import SearchBar from "../../../components/ui/searchbar/SearchBar";
import {
  getSales,
  getSaleItems,
  deleteSale,
} from "../api/salesApi";
import SaleItemsModal from "../components/SaleItemsModal";
import ConfirmDialog from "../../../components/ui/confirmdialog/ConfirmDialog";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, Pencil, Trash2 } from "lucide-react";
import { useToast } from "../../../contexts/ToastContext";
import Button from "../../../components/ui/button/Button";

type Sale = {
  id: number;

  customer_id?: number;

  customer_name?: string | null;

  subtotal: number;
  discount: number;
  tax: number;
  grand_total: number;

  payment_method: string;
  payment_status?: string;
  paid_amount?: number;
  due_amount?: number;
  created_at: string;
};

type SaleItem = {
  id: number;
  item_name: string;
  brand?: string;
  size?: string;
  color?: string;
  quantity: number;
  selling_price: number;
  total: number;
};

function SalesHistoryPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [search, setSearch] = useState("");
  const [selectedSaleItems, setSelectedSaleItems] = useState<SaleItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [selectedSaleNumber, setSelectedSaleNumber] = useState<number | undefined>(undefined);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteSuccessOpen, setDeleteSuccessOpen] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  async function loadSales() {
    setLoading(true);
    try {
      const data = await getSales();
      setSales(data || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSales();
  }, []);

  async function openSaleDetails(sale: Sale, displayNumber: number) {
  const items = await getSaleItems(sale.id);

  setSelectedSale(sale);
  setSelectedSaleNumber(displayNumber);
  setSelectedSaleItems(items || []);
  setModalOpen(true);
}

  const numberedSales = useMemo(
    () =>
      sales.map((s, index) => ({
        ...s,
        displayNo: sales.length - index,
      })),
    [sales]
  );

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return numberedSales;

    return numberedSales.filter((s) => {
      const customer = (s.customer_name || "walk-in customer").toLowerCase();
      const methodLabel =
        s.payment_method === "CREDIT" || s.payment_method === "UDHARI"
          ? "udhari credit pay later"
          : s.payment_method.toLowerCase();
      const dateStr = new Date(s.created_at)
        .toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .toLowerCase();
      const rawDate = new Date(s.created_at).toLocaleString().toLowerCase();
      const billNum = String(s.displayNo);

      return (
        billNum.includes(q.replace(/^#/, "")) ||
        `#${billNum}`.includes(q) ||
        customer.includes(q) ||
        methodLabel.includes(q) ||
        String(s.grand_total).includes(q) ||
        dateStr.includes(q) ||
        rawDate.includes(q)
      );
    });
  }, [numberedSales, search]);

  return (
    <div className="space-y-6">

      <PageHeader
        title="Sales History"
        subtitle="Pichli saari Bikri ka record"
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search bill #, customer, payment, amount, date..."
        />
        <div className="flex items-center gap-3">
          {!loading && sales.length > 0 && (
            <span className="text-xs font-medium text-slate-500">
              {search.trim()
                ? `${filteredSales.length} of ${sales.length} sales`
                : `${sales.length} sales`}
            </span>
          )}
          <Button
            onClick={() => navigate("/sales")}
            className="flex items-center gap-2"
          >
            <ArrowLeft size={18} />
            Back to Sales
          </Button>
        </div>
      </div>

      {/* SALES TABLE */}

<div className="kg-table-wrap">

  {loading ? (

    <div className="p-10 text-center text-sm text-slate-500">
      Loading sales...
    </div>

  ) : filteredSales.length === 0 ? (

    <div className="p-10 text-center text-sm text-slate-400">
      {search.trim()
        ? `No sales matching "${search.trim()}"`
        : "No sales found"}
    </div>

  ) : (

    <table className="kg-table">

      <thead>

        <tr>

          <th>Bill #</th>
          <th className="!text-right">Amount</th>
          <th>Customer</th>
          <th>Payment</th>
          <th>Date & Time</th>
          <th className="!text-center">Action</th>

        </tr>

      </thead>

      <tbody>

        {filteredSales.map((s) => {
          const displayNo = s.displayNo;
          return (
          <tr key={s.id}>

            <td>
              <span className="kg-id-badge">#{displayNo}</span>
            </td>

            <td className="text-right font-semibold text-slate-900 tabular-nums">
              ₹{Number(s.grand_total || 0).toLocaleString("en-IN")}
            </td>

            <td>

              {s.customer_name ? (

                <span className="font-medium text-slate-800">
                  {s.customer_name}
                </span>

              ) : (

                <span className="text-slate-400">
                  Walk-in Customer
                </span>

              )}

            </td>

            <td>

              <div className="flex flex-col items-start gap-1">
                <span
                  className={`
                    inline-flex
                    rounded-full
                    px-2.5
                    py-0.5
                    text-xs
                    font-semibold
                    ring-1
                    ring-inset

                    ${
                      s.payment_method === "CASH"
                        ? "bg-amber-50 text-amber-700 ring-amber-200/80"
                        : s.payment_method === "CREDIT" || s.payment_method === "UDHARI"
                        ? "bg-rose-50 text-rose-700 ring-rose-200/80"
                        : "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                    }
                  `}
                >

                  {s.payment_method === "CREDIT" || s.payment_method === "UDHARI"
                    ? "Udhari"
                    : s.payment_method}

                </span>

                {(s.payment_method === "CREDIT" || s.payment_method === "UDHARI") &&
                  (s.due_amount ?? 0) > 0 && (
                    <span className="text-[11px] font-medium text-rose-600 tabular-nums">
                      Bakaya ₹{Number(s.due_amount).toLocaleString("en-IN")}
                    </span>
                  )}
              </div>

            </td>

            <td className="whitespace-nowrap">
              <div className="font-medium text-slate-700">
                {new Date(s.created_at).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </div>
              <div className="text-xs text-slate-400">
                {new Date(s.created_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </td>

            <td>

              <div className="flex justify-center gap-2">

                <button
                  type="button"
                  onClick={() => openSaleDetails(s, displayNo)}
                  className="kg-action-btn kg-action-view"
                >
                  <Eye size={13} />
                  View
                </button>

                <button
                  type="button"
                  onClick={() =>
                    navigate(`/sales/edit/${s.id}`)
                  }
                  className="kg-action-btn kg-action-edit"
                >
                  <Pencil size={13} />
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteId(s.id)}
                  className="kg-action-btn kg-action-delete"
                >
                  <Trash2 size={13} />
                  Delete
                </button>

              </div>

            </td>

          </tr>
          );
        })}

      </tbody>

    </table>

  )}


        <ConfirmDialog
  open={deleteId !== null}
  title="Delete Sale"
  message="Are you sure you want to delete this sale? This action cannot be undone."
  confirmText="Yes, Delete"
  cancelText="Cancel"
  type="danger"
  onCancel={() => setDeleteId(null)}
  onConfirm={async () => {
    if (!deleteId) return;

    const id = deleteId;

    setDeleteId(null);

    try {
      await deleteSale(id);
      await loadSales(); // 🔥 IMPORTANT
      
      setDeleteSuccessOpen(true);
    } catch (err: any) {
      toast.error({
        title: "Operation Failed",
        description:
          err?.response?.data?.error ||
          err?.response?.data?.message ||
          err.message,
      });
    }
  }}
/>

<ConfirmDialog
  open={deleteSuccessOpen}
  title="Sale Deleted"
  message="Sale successfully delete ho gayi hai."
  confirmText="OK"
  cancelText={undefined}
  type="info"
  onCancel={() => setDeleteSuccessOpen(false)}
  onConfirm={() => setDeleteSuccessOpen(false)}
/>



      </div>

      <SaleItemsModal
  open={modalOpen}
  sale={selectedSale}
  items={selectedSaleItems}
  displayNumber={selectedSaleNumber}
  onClose={() => {
    setModalOpen(false);
    setSelectedSale(null);
    setSelectedSaleNumber(undefined);
    setSelectedSaleItems([]);
  }}
/>

    </div>
  );
}

export default SalesHistoryPage;