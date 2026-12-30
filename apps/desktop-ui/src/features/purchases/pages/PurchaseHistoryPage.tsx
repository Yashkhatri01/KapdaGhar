import { useEffect, useMemo, useState } from "react";
import PageHeader from "../../../components/shared/pageheader/PageHeader";
import SearchBar from "../../../components/ui/searchbar/SearchBar";
import {
  getPurchases,
  getPurchaseItems,
  deletePurchase,
} from "../api/purchaseApi";

import ConfirmDialog from "../../../components/ui/confirmdialog/ConfirmDialog";
import PurchaseItemsModal from "../components/PurchaseItemsModal";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, Pencil, Trash2 } from "lucide-react";
import { useToast } from "../../../contexts/ToastContext";
import Button from "../../../components/ui/button/Button";

type Purchase = {
  id: number;

  supplier_id?: number;
  supplier_name?: string | null;

  total: number;

  created_at: string;
};

type PurchaseItem = {
  id: number;

  item_name: string;

  brand?: string;
  size?: string;
  color?: string;

  quantity: number;

  unit_cost: number;

  total: number;
};

function PurchaseHistoryPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [search, setSearch] = useState("");
  const [selectedPurchaseItems, setSelectedPurchaseItems] = useState<PurchaseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPurchase, setSelectedPurchase] =
    useState<Purchase | null>(null);
  const [selectedPurchaseNumber, setSelectedPurchaseNumber] = useState<
    number | undefined
  >(undefined);
  const toast = useToast();
  const navigate = useNavigate();
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [deleteSuccessOpen, setDeleteSuccessOpen] =
  useState(false);


  async function loadPurchases() {
    setLoading(true);

    try {
      const data = await getPurchases();
      setPurchases(data || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPurchases();
  }, []);

  async function openPurchaseDetails(
    purchase: Purchase,
    displayNumber: number
  ) {
    const items = await getPurchaseItems(
      purchase.id
    );

    setSelectedPurchase(purchase);
    setSelectedPurchaseNumber(displayNumber);
    setSelectedPurchaseItems(items || []);
    setModalOpen(true);
  }

  const numberedPurchases = useMemo(
    () =>
      purchases.map((p, index) => ({
        ...p,
        displayNo: purchases.length - index,
      })),
    [purchases]
  );

  const filteredPurchases = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return numberedPurchases;

    return numberedPurchases.filter((p) => {
      const supplier = (p.supplier_name || "unknown supplier").toLowerCase();
      const dateStr = new Date(p.created_at)
        .toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .toLowerCase();
      const rawDate = new Date(p.created_at).toLocaleString().toLowerCase();
      const purchaseNum = String(p.displayNo);

      return (
        purchaseNum.includes(q.replace(/^#/, "")) ||
        `#${purchaseNum}`.includes(q) ||
        supplier.includes(q) ||
        String(p.total).includes(q) ||
        dateStr.includes(q) ||
        rawDate.includes(q)
      );
    });
  }, [numberedPurchases, search]);

  return (
    <div className="space-y-6">

      <PageHeader
        title="Purchase History"
        subtitle="Pichli saari Purchases ka record"
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search purchase #, supplier, amount, date..."
        />
        <div className="flex items-center gap-3">
          {!loading && purchases.length > 0 && (
            <span className="text-xs font-medium text-slate-500">
              {search.trim()
                ? `${filteredPurchases.length} of ${purchases.length} purchases`
                : `${purchases.length} purchases`}
            </span>
          )}
          <Button
            onClick={() => navigate("/purchases")}
            className="flex items-center gap-2"
          >
            <ArrowLeft size={18} />
            Back to Purchases
          </Button>
        </div>
      </div>

      <div className="kg-table-wrap">

        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500">
            Loading purchases...
          </p>
        ) : filteredPurchases.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-400">
            {search.trim()
              ? `No purchases matching "${search.trim()}"`
              : "No purchases found"}
          </p>
        ) : (

          <table className="kg-table">

            <thead>

              <tr>
                <th>Purchase #</th>
                <th className="!text-right">Amount</th>
                <th>Supplier</th>
                <th>Date & Time</th>
                <th className="!text-center">Action</th>
              </tr>

            </thead>

            <tbody>

              {filteredPurchases.map((p) => {
                const displayNo = p.displayNo;
                return (
                <tr key={p.id}>

                  <td>
                    <span className="kg-id-badge">#{displayNo}</span>
                  </td>

                  <td className="text-right font-semibold text-slate-900 tabular-nums">
                    ₹{Number(p.total || 0).toLocaleString("en-IN")}
                  </td>

                  <td>
                    {p.supplier_name ? (
                      <span className="font-medium text-slate-800">
                        {p.supplier_name}
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        Unknown Supplier
                      </span>
                    )}
                  </td>

                  <td className="whitespace-nowrap">
                    <div className="font-medium text-slate-700">
                      {new Date(p.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                    <div className="text-xs text-slate-400">
                      {new Date(p.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </td>

                  <td>
                    <div className="flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => openPurchaseDetails(p, displayNo)}
                        className="kg-action-btn kg-action-view"
                      >
                        <Eye size={13} />
                        View
                      </button>

                      <button
                        type="button"
                        onClick={() => navigate(`/purchases/edit/${p.id}`)}
                        className="kg-action-btn kg-action-edit"
                      >
                        <Pencil size={13} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteId(p.id)}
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

      </div>

            <PurchaseItemsModal
        open={modalOpen}
        purchase={selectedPurchase}
        items={selectedPurchaseItems}
        displayNumber={selectedPurchaseNumber}
        onClose={() => {
          setModalOpen(false);
          setSelectedPurchase(null);
          setSelectedPurchaseNumber(undefined);
          setSelectedPurchaseItems([]);
        }}
      />

      <ConfirmDialog
  open={deleteId !== null}
  title="Delete Purchase"
  message="Are you sure you want to delete this purchase? This action cannot be undone."
  confirmText="Yes, Delete"
  cancelText="Cancel"
  type="danger"
  onCancel={() => setDeleteId(null)}
  onConfirm={async () => {
    if (!deleteId) return;

    const id = deleteId;

    setDeleteId(null);

    try {
      await deletePurchase(id);

      await loadPurchases();

      setDeleteSuccessOpen(true);

    } catch (err: any) {
      toast.error({
  title: "Operation Failed",
  description: err.message,
});
    }
  }}
/>

<ConfirmDialog
  open={deleteSuccessOpen}
  title="Purchase Deleted"
  message="Purchase successfully delete ho gayi hai."
  confirmText="OK"
  cancelText={undefined}
  type="info"
  onCancel={() => setDeleteSuccessOpen(false)}
  onConfirm={() => setDeleteSuccessOpen(false)}
/>

    </div>
  );
}

export default PurchaseHistoryPage;