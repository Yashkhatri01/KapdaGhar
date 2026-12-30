import { useState } from "react";
import Modal from "../../../components/ui/modal/Modal";
import Button from "../../../components/ui/button/Button";
import CustomerSelector from "../../../components/shared/customerselector/CustomerSelector";
import type { Customer } from "../../customers/types/customer";

type Props = {
  open: boolean;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    customer_id: number;
    amount: number;
    remarks?: string;
  }) => Promise<void>;
};

function AddOpeningBalanceForm({
  saving = false,
  onClose,
  onSubmit,
}: Omit<Props, "open">) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [amountInput, setAmountInput] = useState("");
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState<string | null>(null);

  const amount = Number(amountInput);
  const isValid =
    Boolean(customer) &&
    amountInput.trim() !== "" &&
    Number.isFinite(amount) &&
    amount > 0;

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!customer) {
      setError("Walk-in customer ka Udhari khata nahi ban sakta. Customer select karein.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("0 se zyada valid bakaya amount daalein.");
      return;
    }

    setError(null);
    await onSubmit({
      customer_id: customer.id,
      amount,
      remarks: remarks.trim() || "Purana Bakaya",
    });
  }

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5">
      <p className="text-xs text-gray-500">
        Agar kisi customer ka pehle se koi bakaya (opening balance) chal raha hai to yahan add karein. Isse Cash Book ya Inventory par koi effect nahi padega.
      </p>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Customer Select Karein
        </label>
        <CustomerSelector
          value={customer}
          onSelect={(selected) => {
            setCustomer(selected);
            setError(null);
          }}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Bakaya Amount (₹)
        </label>
        <input
          type="number"
          min={0.01}
          step="any"
          value={amountInput}
          onChange={(e) => {
            setAmountInput(e.target.value);
            setError(null);
          }}
          placeholder="e.g. 1500"
          className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Remarks (Optional)
        </label>
        <input
          type="text"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="e.g. Purana copy se transfer kiya"
          className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-3 border-t pt-4">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={saving} disabled={!isValid}>
          Add to Bakaya
        </Button>
      </div>
    </form>
  );
}

function AddOpeningBalanceModal({
  open,
  saving = false,
  onClose,
  onSubmit,
}: Props) {
  return (
    <Modal
      isOpen={open}
      title="Add Purana Bakaya (Opening Balance)"
      onClose={onClose}
    >
      {open && (
        <AddOpeningBalanceForm
          saving={saving}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </Modal>
  );
}

export default AddOpeningBalanceModal;
