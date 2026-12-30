import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ArrowRight, History, Home, Info } from "lucide-react";

import PageHeader from "../../../components/shared/pageheader/PageHeader";
import InventorySelector from "../../../components/shared/inventoryselector/InventorySelector";
import {
  useInventorySelector,
  type InventoryItem,
} from "../../../components/shared/inventoryselector/useInventorySelector";
import Currency from "../../../components/shared/currency/Currency";
import Button from "../../../components/ui/button/Button";
import EmptyState from "../../../components/ui/emptystate/EmptyState";
import { useToast } from "../../../contexts/ToastContext";

import {
  getSelfConsumptionItems,
  getSelfConsumptions,
} from "../api/selfConsumptionApi";
import { useSelfConsumptionCart } from "../hooks/useSelfConsumptionCart";
import SelfConsumptionItemsModal from "../components/SelfConsumptionItemsModal";
import type {
  SelfConsumption,
  SelfConsumptionItem,
} from "../types/selfConsumption";

const QUICK_REASONS = [
  "Family Use",
  "Personal Use",
  "Gift",
  "Shop Use",
];

function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const serverMessage = err.response?.data?.message;
    if (typeof serverMessage === "string" && serverMessage.trim()) {
      return serverMessage;
    }
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return fallback;
}

function SelfConsumptionPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const toastRef = useRef(toast);
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  const {
    items: inventoryItems,
    loading: inventoryLoading,
    refreshItems,
  } = useInventorySelector();

  const {
    cart,
    remarks,
    setRemarks,
    addItem,
    increaseQty,
    decreaseQty,
    removeItem,
    clearCart,
    totals,
    submit,
    submitting,
  } = useSelfConsumptionCart();

  const [entries, setEntries] = useState<SelfConsumption[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(true);

  const [selectedEntry, setSelectedEntry] = useState<SelfConsumption | null>(
    null
  );
  const [selectedItems, setSelectedItems] = useState<SelfConsumptionItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const loadEntries = useCallback(async () => {
    setEntriesLoading(true);
    try {
      const data = await getSelfConsumptions();
      setEntries(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      toastRef.current.error({
        title: "Failed to load entries",
        description: getErrorMessage(err, "Please try again."),
      });
    } finally {
      setEntriesLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getSelfConsumptions()
      .then((data) => {
        if (active) {
          setEntries(Array.isArray(data) ? data : []);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          toastRef.current.error({
            title: "Failed to load entries",
            description: getErrorMessage(err, "Please try again."),
          });
        }
      })
      .finally(() => {
        if (active) {
          setEntriesLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function handleSelectInventory(item: InventoryItem) {
    const result = addItem(item);
    if (!result.ok) {
      if (result.reason === "out_of_stock") {
        toast.warning({
          title: "Out of Stock",
          description: `${item.item_name} ka stock available nahi hai.`,
        });
      } else {
        toast.warning({
          title: "Stock Limit Reached",
          description: `${item.item_name} ka sirf ${item.stock} stock available hai.`,
        });
      }
    }
  }

  function handleIncrease(inventoryId: number, itemName: string, stock: number) {
    const result = increaseQty(inventoryId);
    if (!result.ok) {
      toast.warning({
        title: "Stock Limit Reached",
        description: `${itemName} ka sirf ${stock} stock available hai.`,
      });
    }
  }

  async function handleSave() {
    try {
      const res = await submit();
      if (!res) return;

      toast.success({
        title: "Self Consumption Saved",
        description: `Entry #${res.self_consumption_id} saved (Cost: ₹${res.total_cost}). Stock updated.`,
      });

      await Promise.all([loadEntries(), refreshItems()]);
    } catch (err: unknown) {
      toast.error({
        title: "Save Failed",
        description: getErrorMessage(err, "Entry save nahi ho saki."),
      });
    }
  }

  async function openEntryDetails(entry: SelfConsumption) {
    setSelectedEntry(entry);
    setSelectedItems([]);
    setModalOpen(true);
    setItemsLoading(true);

    try {
      const data = await getSelfConsumptionItems(entry.id);
      setSelectedItems(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      toast.error({
        title: "Failed to load items",
        description: getErrorMessage(err, "Please try again."),
      });
    } finally {
      setItemsLoading(false);
    }
  }

  const recentEntries = entries.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <PageHeader
        title="Self Consumption (Ghar ka Use)"
        subtitle="Dukaan se ghar ya personal use ke liye rakhe gaye maal ki entry"
        actions={
          <Button
            leftIcon={<History size={18} />}
            rightIcon={<ArrowRight size={16} />}
            onClick={() => navigate("/self-consumption/history")}
          >
            History
          </Button>
        }
      />

      {/* INFO NOTICE */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900">
        <Info size={18} className="mt-0.5 shrink-0 text-amber-600" />
        <p>
          Self Consumption ko <span className="font-semibold">Sale nahi</span>{" "}
          mana jata. Revenue <span className="font-semibold">₹0</span> rahega,
          inventory stock kam hoga, aur business cost{" "}
          <span className="font-semibold">purchase price</span> par calculate
          hogi.
        </p>
      </div>

      {/* MAIN 2-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {/* LEFT SIDE - PRODUCT SEARCH */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-xl lg:sticky lg:top-6">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900">
              Select Item (Inventory Search)
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Maal search karke self consumption entry me add karein
            </p>

            <div className="mt-4 h-px bg-gradient-to-r from-transparent via-blue-200/70 to-transparent" />

            <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-5">
              <InventorySelector
                items={inventoryItems}
                loading={inventoryLoading}
                onSelect={handleSelectInventory}
                priceType="purchase"
                clearOnSelect
              />
            </div>

            {/* QUICK SUMMARY */}
            <div className="mt-5 grid grid-cols-2 gap-4">
              <div className="rounded-xl border bg-white p-4">
                <div className="text-xs text-gray-500">Total Quantity</div>
                <div className="mt-1 text-xl font-bold text-gray-900">
                  {totals.totalQty}
                </div>
              </div>

              <div className="rounded-xl border bg-white p-4">
                <div className="text-xs text-gray-500">
                  Total Cost (Purchase)
                </div>
                <div className="mt-1 text-xl font-bold text-indigo-700">
                  <Currency value={totals.totalCost} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE - REMARKS + CURRENT ENTRY */}
        <div className="flex flex-col gap-4">
          {/* REMARKS CARD */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-lg">
            <h2 className="text-lg font-semibold text-gray-900">
              Remarks / Reason (Optional)
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Kis kaam ke liye maal nikala gaya hai (jaise family use, gift,
              shop display)
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {QUICK_REASONS.map((reason) => {
                const active = remarks.trim() === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setRemarks(reason)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                        : "border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-300 hover:bg-gray-100"
                    }`}
                  >
                    {reason}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Ghar ke liye kurta liya / Diwali gift..."
              className="mt-3 w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
            />
          </div>

          {/* CART CARD */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-xl">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">Current Entry</h2>
                {cart.length > 0 && (
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                    {cart.length} {cart.length === 1 ? "item" : "items"}
                  </span>
                )}
              </div>

              {cart.length === 0 ? (
                <div className="mt-5">
                  <EmptyState
                    icon={
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                        <Home size={28} />
                      </div>
                    }
                    title="No Items Selected"
                    description="Left side se inventory item search karke add karein."
                  />
                </div>
              ) : (
                <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <div
                      key={item.inventory_id}
                      className="rounded-2xl border border-gray-200 bg-white p-4 transition-all duration-200 hover:border-blue-200 hover:shadow-md"
                    >
                      {/* TOP */}
                      <div className="flex justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-semibold text-gray-900">
                            {item.item_name}
                            {item.brand && ` (${item.brand})`}
                          </h3>
                          <p className="mt-1 text-xs text-gray-500">
                            {[item.category, item.size, item.color]
                              .filter(Boolean)
                              .join(" • ") || "-"}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            Unit Cost: <Currency value={item.unit_cost} /> •
                            Available Stock:{" "}
                            <span className="font-medium text-green-700">
                              {item.stock}
                            </span>
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <div className="text-xs text-gray-500">Cost</div>
                          <div className="text-xl font-bold text-indigo-700">
                            <Currency value={item.quantity * item.unit_cost} />
                          </div>
                        </div>
                      </div>

                      {/* BOTTOM */}
                      <div className="mt-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => decreaseQty(item.inventory_id)}
                            className="h-9 w-9 rounded-xl border transition hover:bg-gray-100"
                          >
                            −
                          </button>

                          <div className="w-10 text-center font-semibold">
                            {item.quantity}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleIncrease(
                                item.inventory_id,
                                item.item_name,
                                item.stock
                              )
                            }
                            className="h-9 w-9 rounded-xl border transition hover:bg-gray-100"
                          >
                            +
                          </button>
                        </div>

                        <Button
                          variant="secondary"
                          onClick={() => removeItem(item.inventory_id)}
                          className="!border-red-200 !text-red-600 hover:!bg-red-50"
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* FOOTER */}
              {cart.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-5">
                  <div>
                    <div className="text-xs text-gray-500">
                      Total Items: {totals.totalQty} • Revenue: ₹0
                    </div>
                    <div className="mt-1 text-2xl font-bold text-indigo-700">
                      <Currency value={totals.totalCost} />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button variant="secondary" onClick={clearCart}>
                      Clear
                    </Button>

                    <Button loading={submitting} onClick={handleSave}>
                      Save Entry
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* RECENT ENTRIES */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg">
        <div className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Recent Self Consumptions
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Last few self consumption entries
              </p>
            </div>

            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
              {entries.length} Entries
            </span>
          </div>

          <div className="mt-5 h-px bg-gradient-to-r from-transparent via-blue-200/70 to-transparent" />

          {entriesLoading ? (
            <div className="py-8 text-center text-sm text-gray-500">
              Loading recent entries...
            </div>
          ) : recentEntries.length === 0 ? (
            <div className="mt-5 rounded-xl border-2 border-dashed border-gray-200 py-10 text-center text-sm text-gray-400">
              Abhi tak koi self consumption entry nahi hai.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="kg-table kg-table-compact">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Remarks</th>
                    <th className="!text-right">Cost</th>
                    <th>Date</th>
                    <th className="!text-center">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {recentEntries.map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        <span className="kg-id-badge">#{entry.id}</span>
                      </td>

                      <td className="text-slate-700">
                        {entry.remarks || (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      <td className="text-right font-semibold tabular-nums text-slate-900">
                        <Currency value={entry.total_cost} />
                      </td>

                      <td className="whitespace-nowrap text-slate-500">
                        {new Date(entry.created_at).toLocaleString()}
                      </td>

                      <td className="text-center">
                        <button
                          type="button"
                          onClick={() => openEntryDetails(entry)}
                          className="kg-action-btn kg-action-view"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <SelfConsumptionItemsModal
        open={modalOpen}
        entry={selectedEntry}
        items={selectedItems}
        inventoryItems={inventoryItems}
        loading={itemsLoading}
        onClose={() => {
          setModalOpen(false);
          setSelectedEntry(null);
          setSelectedItems([]);
        }}
      />
    </div>
  );
}

export default SelfConsumptionPage;
