import { useState } from "react";
import Modal from "../../../components/ui/modal/Modal";
import Button from "../../../components/ui/button/Button";
import Currency from "../../../components/shared/currency/Currency";
import type { CreditAccount } from "../types/creditAccount";

type Props = {
  open: boolean;
  account: CreditAccount | null;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    customer_id: number;
    amount: number;
    payment_method: "CASH" | "UPI";
    remarks?: string;
  }) => Promise<void>;
};

function ReceivePaymentForm({
  account,
  saving = false,
  onClose,
  onSubmit,
}: Omit<Props, "open"> & { account: CreditAccount }) {
  const [amountInput, setAmountInput] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "UPI">("CASH");
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState<string | null>(null);

  const amount = Number(amountInput);
  const isValidAmount =
    amountInput.trim() !== "" &&
    Number.isFinite(amount) &&
    amount > 0 &&
    amount <= account.balance;
  const remainingAfter = Math.max(
    0,
    Math.round((account.balance - (Number.isFinite(amount) ? amount : 0)) * 100) /
      100
  );

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!isValidAmount) {
      setError(
        amount > account.balance
          ? `Amount bakaya (₹${account.balance}) se zyada nahi ho sakta.`
          : "0 se zyada valid payment amount daalein."
      );
      return;
    }

    setError(null);
    await onSubmit({
      customer_id: account.customer_id,
      amount,
      payment_method: paymentMethod,
      remarks: remarks.trim() || undefined,
    });
  }

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5">
      <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-rose-600">
            Current Bakaya (Pending Amount)
          </p>
          <p className="text-2xl font-bold text-rose-700 mt-0.5">
            <Currency value={account.balance} />
          </p>
        </div>
        {account.customer_phone && (
          <span className="text-xs text-gray-600 bg-white border border-rose-100 rounded-lg px-2.5 py-1">
            {account.customer_phone}
          </span>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Kitna paisa mila? (Received Amount ₹)
        </label>
        <input
          type="number"
          min={0.01}
          step="any"
          max={account.balance}
          value={amountInput}
          onChange={(e) => {
            setAmountInput(e.target.value);
            setError(null);
          }}
          placeholder={`Max ₹${account.balance}`}
          autoFocus
          className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setAmountInput(String(account.balance));
              setError(null);
            }}
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
          >
            Poora Bakaya (₹{account.balance})
          </button>
          {account.balance >= 2 && (
            <button
              type="button"
              onClick={() => {
                setAmountInput(String(Math.floor(account.balance / 2)));
                setError(null);
              }}
              className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
            >
              50% (₹{Math.floor(account.balance / 2)})
            </button>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Payment Mode (Kaise mila?)
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setPaymentMethod("CASH")}
            className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
              paymentMethod === "CASH"
                ? "border-amber-400 bg-amber-100 text-amber-900"
                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            💵 CASH
          </button>
          <button
            type="button"
            onClick={() => setPaymentMethod("UPI")}
            className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
              paymentMethod === "UPI"
                ? "border-emerald-400 bg-emerald-100 text-emerald-900"
                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            📱 UPI
          </button>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Remarks (Optional)
        </label>
        <input
          type="text"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="e.g. PhonePe se aaya / dukaan par jama kiya"
          className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
        />
      </div>

      {isValidAmount && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm flex items-center justify-between">
          <span className="text-emerald-800">
            Payment ke baad bacha hua bakaya:
          </span>
          <span className="font-bold text-emerald-900">
            <Currency value={remainingAfter} />
          </span>
        </div>
      )}

      <p className="text-xs text-gray-500">
        💡 Ye payment automatically <strong>Cash Book</strong> me INCOME ke roop me add ho jayegi.
      </p>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-3 border-t pt-4">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={saving} disabled={!isValidAmount}>
          Save Payment (Jama Karein)
        </Button>
      </div>
    </form>
  );
}

function ReceivePaymentModal({
  open,
  account,
  saving = false,
  onClose,
  onSubmit,
}: Props) {
  if (!account) return null;

  return (
    <Modal
      isOpen={open}
      title={`Payment Receive • ${account.customer_name || `Customer #${account.customer_id}`}`}
      onClose={onClose}
    >
      {open && (
        <ReceivePaymentForm
          key={account.id}
          account={account}
          saving={saving}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </Modal>
  );
}

export default ReceivePaymentModal;
