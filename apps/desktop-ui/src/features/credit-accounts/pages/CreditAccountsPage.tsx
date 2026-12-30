import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  CheckCircle2,
  HandCoins,
  IndianRupee,
  Info,
  Phone,
  Plus,
  Users,
  Wallet,
} from "lucide-react";

import PageHeader from "../../../components/shared/pageheader/PageHeader";
import StatCard from "../../../components/shared/statcard/StatCard";
import Currency from "../../../components/shared/currency/Currency";
import Button from "../../../components/ui/button/Button";
import SearchBar from "../../../components/ui/searchbar/SearchBar";
import EmptyState from "../../../components/ui/emptystate/EmptyState";
import { useToast } from "../../../contexts/ToastContext";

import {
  addOpeningBalance,
  getCreditAccountDetails,
  getCreditAccounts,
  getCreditSummary,
  receiveCreditPayment,
} from "../api/creditAccountApi";
import ReceivePaymentModal from "../components/ReceivePaymentModal";
import AddOpeningBalanceModal from "../components/AddOpeningBalanceModal";
import CreditLedgerModal from "../components/CreditLedgerModal";
import type {
  CreditAccount,
  CreditAccountDetails,
  CreditSummary,
} from "../types/creditAccount";

function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const serverMessage = err.response?.data?.message || err.response?.data?.error;
    if (typeof serverMessage === "string" && serverMessage.trim()) {
      return serverMessage;
    }
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return fallback;
}

type StatusFilter = "ALL" | "DUE" | "CLEARED";

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Sabhi (All)" },
  { value: "DUE", label: "Bakaya Baaki" },
  { value: "CLEARED", label: "Clear Ho Gaya" },
];

function CreditAccountsPage() {
  const toast = useToast();
  const toastRef = useRef(toast);
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  const [accounts, setAccounts] = useState<CreditAccount[]>([]);
  const [summary, setSummary] = useState<CreditSummary>({
    total_outstanding: 0,
    total_borrowed: 0,
    total_paid: 0,
    active_accounts: 0,
    total_accounts: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  // Receive Payment modal
  const [paymentAccount, setPaymentAccount] = useState<CreditAccount | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);

  // Opening Balance modal
  const [openingModalOpen, setOpeningModalOpen] = useState(false);
  const [openingSaving, setOpeningSaving] = useState(false);

  // Ledger modal
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerDetails, setLedgerDetails] =
    useState<CreditAccountDetails | null>(null);

  const loadData = useCallback(async (q: string, status: StatusFilter) => {
    setLoading(true);
    try {
      const [accountsData, summaryData] = await Promise.all([
        getCreditAccounts({ search: q, status }),
        getCreditSummary(),
      ]);
      setAccounts(Array.isArray(accountsData) ? accountsData : []);
      if (summaryData) {
        setSummary(summaryData);
      }
    } catch (err: unknown) {
      toastRef.current.error({
        title: "Failed to load Udhari data",
        description: getErrorMessage(err, "Please try again."),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      Promise.all([
        getCreditAccounts({ search, status: statusFilter }),
        getCreditSummary(),
      ])
        .then(([accountsData, summaryData]) => {
          if (!active) return;
          setAccounts(Array.isArray(accountsData) ? accountsData : []);
          if (summaryData) {
            setSummary(summaryData);
          }
        })
        .catch((err: unknown) => {
          if (!active) return;
          toastRef.current.error({
            title: "Failed to load Udhari data",
            description: getErrorMessage(err, "Please try again."),
          });
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, statusFilter]);

  async function openLedger(account: CreditAccount) {
    setLedgerOpen(true);
    setLedgerLoading(true);
    setLedgerDetails(null);

    try {
      const data = await getCreditAccountDetails(account.customer_id);
      setLedgerDetails(data);
    } catch (err: unknown) {
      toastRef.current.error({
        title: "Khata load nahi hua",
        description: getErrorMessage(err, "Please try again."),
      });
    } finally {
      setLedgerLoading(false);
    }
  }

  function openReceivePayment(account: CreditAccount) {
    setPaymentAccount(account);
    setPaymentModalOpen(true);
  }

  async function handleReceivePayment(payload: {
    customer_id: number;
    amount: number;
    payment_method: "CASH" | "UPI";
    remarks?: string;
  }) {
    setPaymentSaving(true);
    try {
      const result = await receiveCreditPayment(payload);
      toastRef.current.success({
        title: "Payment Jama Ho Gayi",
        description: `₹${payload.amount} (${payload.payment_method}) receive hua. Naya bakaya: ₹${result.account.balance}.`,
      });
      setPaymentModalOpen(false);
      setPaymentAccount(null);
      await loadData(search, statusFilter);

      if (ledgerOpen && ledgerDetails?.customer.id === payload.customer_id) {
        const refreshed = await getCreditAccountDetails(payload.customer_id);
        setLedgerDetails(refreshed);
      }
    } catch (err: unknown) {
      toastRef.current.error({
        title: "Payment Save Nahi Hui",
        description: getErrorMessage(err, "Please try again."),
      });
    } finally {
      setPaymentSaving(false);
    }
  }

  async function handleAddOpeningBalance(payload: {
    customer_id: number;
    amount: number;
    remarks?: string;
  }) {
    setOpeningSaving(true);
    try {
      const result = await addOpeningBalance(payload);
      toastRef.current.success({
        title: "Purana Bakaya Add Ho Gaya",
        description: `₹${payload.amount} add hua. Naya total bakaya: ₹${result.account.balance}.`,
      });
      setOpeningModalOpen(false);
      await loadData(search, statusFilter);
    } catch (err: unknown) {
      toastRef.current.error({
        title: "Bakaya Add Nahi Hua",
        description: getErrorMessage(err, "Please try again."),
      });
    } finally {
      setOpeningSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <PageHeader
        title="Udhari / Bakaya Khata"
        subtitle="Customers ka baaki paisa (credit accounts) aur vasooli ka hisaab"
        actions={
          <Button
            leftIcon={<Plus size={18} />}
            onClick={() => setOpeningModalOpen(true)}
          >
            Add Purana Bakaya
          </Button>
        }
      />

      {/* HINGLISH INFO BANNER */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-blue-900">
        <Info size={18} className="mt-0.5 shrink-0 text-blue-600" />
        <p>
          Sales me jab aap <strong>Udhari (Pay Later)</strong> select karte hain,
          to customer ka bacha hua paisa automatically yahan add ho jata hai.
          Walk-in customer ko Udhari allowed nahi hai. Jab customer paisa lautaye
          to <strong>Receive</strong> button se jama karein — wo Cash Book me bhi
          automatically jud jayega.
        </p>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Bakaya"
          subtitle="Lena Baaki Hai"
          value={`₹${summary.total_outstanding}`}
          icon={HandCoins}
          iconBg="bg-rose-100"
          iconColor="text-rose-700"
        />

        <StatCard
          title="Active Accounts"
          subtitle="Jinpe Bakaya Hai"
          value={summary.active_accounts}
          icon={Users}
          iconBg="bg-amber-100"
          iconColor="text-amber-700"
        />

        <StatCard
          title="Total Vasool (Paid)"
          subtitle="Mil Chuka Hai"
          value={`₹${summary.total_paid}`}
          icon={Wallet}
          iconBg="bg-emerald-100"
          iconColor="text-emerald-700"
        />

        <StatCard
          title="Total Udhari Diya"
          subtitle="Ab Tak Kul Udhar"
          value={`₹${summary.total_borrowed}`}
          icon={IndianRupee}
          iconBg="bg-indigo-100"
          iconColor="text-indigo-700"
        />
      </div>

      {/* SEARCH + STATUS FILTER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search customer name or phone..."
        />

        <div className="flex flex-wrap gap-2">
          {FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                    : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ACCOUNTS TABLE */}
      <div className="kg-table-wrap">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Udhari accounts load ho rahe hain...
          </div>
        ) : accounts.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<HandCoins size={32} className="text-gray-400" />}
              title={
                search.trim() || statusFilter !== "ALL"
                  ? "Koi matching khata nahi mila"
                  : "Koi Udhari Khata Nahi Hai"
              }
              description={
                search.trim() || statusFilter !== "ALL"
                  ? "Filter ya search keyword change karke dekhein."
                  : "Sales me Udhari option choose karein ya upar se Purana Bakaya add karein."
              }
              actionLabel={
                search.trim() || statusFilter !== "ALL"
                  ? undefined
                  : "Add Purana Bakaya"
              }
              onAction={
                search.trim() || statusFilter !== "ALL"
                  ? undefined
                  : () => setOpeningModalOpen(true)
              }
            />
          </div>
        ) : (
          <table className="kg-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th className="!text-right">Kul Udhari</th>
                <th className="!text-right">Kul Jama</th>
                <th className="!text-right">Bakaya (Due)</th>
                <th className="!text-center">Status</th>
                <th>Last Update</th>
                <th className="!text-center">Actions</th>
              </tr>
            </thead>

            <tbody>
              {accounts.map((acc) => {
                const isCleared = acc.balance <= 0;
                return (
                  <tr key={acc.id}>
                    <td>
                      <div className="font-semibold text-slate-900">
                        {acc.customer_name || `Customer #${acc.customer_id}`}
                      </div>
                      {acc.customer_phone && (
                        <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                          <Phone size={11} />
                          {acc.customer_phone}
                        </div>
                      )}
                    </td>

                    <td className="text-right tabular-nums text-slate-700">
                      <Currency value={acc.total_borrowed} />
                    </td>

                    <td className="text-right tabular-nums font-medium text-emerald-700">
                      <Currency value={acc.total_paid} />
                    </td>

                    <td className="text-right tabular-nums">
                      <span
                        className={`text-base font-bold ${
                          isCleared ? "text-slate-400" : "text-rose-700"
                        }`}
                      >
                        <Currency value={acc.balance} />
                      </span>
                    </td>

                    <td className="text-center">
                      {isCleared ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                          <CheckCircle2 size={12} />
                          Clear
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200/80">
                          Bakaya
                        </span>
                      )}
                    </td>

                    <td className="whitespace-nowrap text-xs text-slate-500">
                      {acc.last_transaction_at
                        ? new Date(acc.last_transaction_at).toLocaleString()
                        : new Date(acc.updated_at).toLocaleString()}
                    </td>

                    <td>
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openLedger(acc)}
                          className="kg-action-btn kg-action-view"
                        >
                          View Khata
                        </button>

                        {!isCleared && (
                          <button
                            type="button"
                            onClick={() => openReceivePayment(acc)}
                            className="kg-action-btn kg-action-edit"
                          >
                            Receive
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* MODALS */}
      <ReceivePaymentModal
        open={paymentModalOpen}
        account={paymentAccount}
        saving={paymentSaving}
        onClose={() => {
          setPaymentModalOpen(false);
          setPaymentAccount(null);
        }}
        onSubmit={handleReceivePayment}
      />

      <AddOpeningBalanceModal
        open={openingModalOpen}
        saving={openingSaving}
        onClose={() => setOpeningModalOpen(false)}
        onSubmit={handleAddOpeningBalance}
      />

      <CreditLedgerModal
        open={ledgerOpen}
        details={ledgerDetails}
        loading={ledgerLoading}
        onClose={() => {
          setLedgerOpen(false);
          setLedgerDetails(null);
        }}
        onReceivePayment={(acc) => {
          setLedgerOpen(false);
          setLedgerDetails(null);
          openReceivePayment(acc);
        }}
      />
    </div>
  );
}

export default CreditAccountsPage;
