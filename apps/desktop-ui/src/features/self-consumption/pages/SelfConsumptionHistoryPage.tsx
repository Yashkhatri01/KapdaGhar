import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Calendar, Home, IndianRupee } from "lucide-react";

import PageHeader from "../../../components/shared/pageheader/PageHeader";
import StatCard from "../../../components/shared/statcard/StatCard";
import Currency from "../../../components/shared/currency/Currency";
import Button from "../../../components/ui/button/Button";
import SearchBar from "../../../components/ui/searchbar/SearchBar";
import EmptyState from "../../../components/ui/emptystate/EmptyState";
import { useInventorySelector } from "../../../components/shared/inventoryselector/useInventorySelector";
import { useToast } from "../../../contexts/ToastContext";

import {
  getSelfConsumptionItems,
  getSelfConsumptions,
} from "../api/selfConsumptionApi";
import SelfConsumptionItemsModal from "../components/SelfConsumptionItemsModal";
import type {
  SelfConsumption,
  SelfConsumptionItem,
} from "../types/selfConsumption";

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

function SelfConsumptionHistoryPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const toastRef = useRef(toast);
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);
  const { items: inventoryItems } = useInventorySelector();

  const [entries, setEntries] = useState<SelfConsumption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [selectedEntry, setSelectedEntry] = useState<SelfConsumption | null>(
    null
  );
  const [selectedItems, setSelectedItems] = useState<SelfConsumptionItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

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
            title: "Failed to load history",
            description: getErrorMessage(err, "Please try again."),
          });
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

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

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;

    return entries.filter((entry) => {
      const dateStr = new Date(entry.created_at).toLocaleString().toLowerCase();
      return (
        String(entry.id).includes(q) ||
        (entry.remarks ?? "").toLowerCase().includes(q) ||
        dateStr.includes(q)
      );
    });
  }, [entries, search]);

  const summary = useMemo(() => {
    const now = new Date();
    const totalCost = entries.reduce((sum, e) => sum + (e.total_cost || 0), 0);
    const monthCost = entries
      .filter((e) => {
        const d = new Date(e.created_at);
        return (
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      })
      .reduce((sum, e) => sum + (e.total_cost || 0), 0);

    return {
      count: entries.length,
      totalCost,
      monthCost,
    };
  }, [entries]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Self Consumption History"
        subtitle="Ghar aur personal use me liye gaye saare maal ka record"
        actions={
          <Button
            leftIcon={<ArrowLeft size={18} />}
            onClick={() => navigate("/self-consumption")}
          >
            Back to Entry
          </Button>
        }
      />

      {/* SUMMARY CARDS */}
      <div className="grid gap-5 md:grid-cols-3">
        <StatCard
          title="Total Entries"
          subtitle="Kul Entries"
          value={summary.count}
          icon={Home}
          iconBg="bg-indigo-100"
          iconColor="text-indigo-700"
        />

        <StatCard
          title="This Month Cost"
          subtitle="Is Mahine ka Kharch"
          value={`₹${summary.monthCost}`}
          icon={Calendar}
          iconBg="bg-amber-100"
          iconColor="text-amber-700"
        />

        <StatCard
          title="Total Cost"
          subtitle="Kul Purchase Cost"
          value={`₹${summary.totalCost}`}
          icon={IndianRupee}
          iconBg="bg-blue-100"
          iconColor="text-blue-700"
        />
      </div>

      {/* SEARCH */}
      <div className="flex items-center justify-between gap-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by ID, remarks, or date..."
        />
      </div>

      {/* TABLE */}
      <div className="kg-table-wrap">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading...
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Home size={32} className="text-gray-400" />}
              title={
                search.trim()
                  ? "No matching entries"
                  : "No self consumption records"
              }
              description={
                search.trim()
                  ? "Try a different keyword."
                  : "Ghar ya personal use ke liye pehli entry banayein."
              }
              actionLabel={search.trim() ? undefined : "New Entry"}
              onAction={
                search.trim() ? undefined : () => navigate("/self-consumption")
              }
            />
          </div>
        ) : (
          <table className="kg-table">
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
              {filteredEntries.map((entry) => (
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
        )}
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

export default SelfConsumptionHistoryPage;
