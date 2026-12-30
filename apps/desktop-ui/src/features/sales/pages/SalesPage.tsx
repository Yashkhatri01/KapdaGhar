import PageHeader from "../../../components/shared/pageheader/PageHeader";
import ItemSelector from "../../../components/shared/itemselector/ItemSelector";
import { useCart } from "../hooks/useCart";
import { useEffect, useState } from "react";
import {
  getSales,
  getSale,
} from "../api/salesApi";
import {
  useNavigate,
  useParams,
} from "react-router-dom";
import { History, ArrowRight, UserPlus, AlertCircle } from "lucide-react";
import ConfirmDialog from "../../../components/ui/confirmdialog/ConfirmDialog";
import CustomerSelector from "../../../components/shared/customerselector/CustomerSelector";
import Button from "../../../components/ui/button/Button";
import Currency from "../../../components/shared/currency/Currency";
import CustomerModal from "../../customers/components/CustomerModal";
import { createCustomer } from "../../customers/api/customerApi";
import type { Customer, CustomerPayload } from "../../customers/types/customer";
import { getCreditAccountDetails } from "../../credit-accounts/api/creditAccountApi";
import type { PaymentMethod } from "../hooks/useCart";
import { useToast } from "../../../contexts/ToastContext";

function SalesPage() {
  const {
  cart,
  addItem,
  increaseQty,
  decreaseQty,
  removeItem,
  clearCart,
  totals,
  checkout,

  paymentMethod,
  setPaymentMethod,
  loadCart,
  updateCustomSellingPrice,

} = useCart();

  const navigate = useNavigate();
  const { id } = useParams();
  const toast = useToast();

  const editingSaleId = id
    ? Number(id)
    : undefined;
  const [sales, setSales] = useState<any[]>([]);
  const [salesLoading, setSalesLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [saleInfoOpen, setSaleInfoOpen] = useState(false);
  const [saleSuccessMessage, setSaleSuccessMessage] = useState<string>(
    "Bikri successfully save ho gayi hai."
  );
  const [saleError, setSaleError] = useState<string | null>(null);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState<string | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerRefreshKey, setCustomerRefreshKey] = useState(0);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);

  // Udhari state
  const [paidAmountInput, setPaidAmountInput] = useState("");
  const [paidMethod, setPaidMethod] = useState<"CASH" | "UPI">("CASH");
  const [existingBalance, setExistingBalance] = useState<number | null>(null);
  const [checkingBalance, setCheckingBalance] = useState(false);
  

  async function loadSales() {
  try {
    setSalesLoading(true);

    const data = await getSales();
    setSales(Array.isArray(data) ? data : []);

  } finally {
    setSalesLoading(false);
  }
}

function checkLossWarning() {
  const warnings = [];

  for (const item of cart) {
    const selling = item.selling_price || 0;
    const purchase = item.purchase_price || 0;

    if (purchase > 0 && selling < purchase) {
      warnings.push({
        name: item.item_name,
        purchase,
        selling,
        loss: purchase - selling,
      });
    }
  }

  return warnings;
}

async function loadSaleForEdit() {
  if (!editingSaleId) return;

  try {
    const data = await getSale(editingSaleId);

    loadCart(
      data.items,
      data.sale.payment_method as PaymentMethod
    );

    if (data.sale.customer_id) {
      const cust: Customer = {
        id: data.sale.customer_id,
        name: data.sale.customer_name || `Customer #${data.sale.customer_id}`,
        created_at: "",
      };
      setSelectedCustomer(cust);
      setCustomerId(cust.id);
      setCustomerName(cust.name);
    } else {
      setSelectedCustomer(null);
      setCustomerId(null);
      setCustomerName(null);
    }

    if (data.sale.payment_method === "CREDIT") {
      setPaidAmountInput(String(data.sale.paid_amount ?? 0));
      setPaidMethod(data.sale.paid_method === "UPI" ? "UPI" : "CASH");
    } else {
      setPaidAmountInput("");
    }
  } catch (err) {
    console.error(err);
  }
}

useEffect(() => {
  loadSales();

  if (editingSaleId) {
    loadSaleForEdit();
  }
}, [editingSaleId]);

// Check existing udhari balance whenever a customer is selected
useEffect(() => {
  if (!customerId) {
    setExistingBalance(null);
    setCheckingBalance(false);
    return;
  }

  let active = true;
  setCheckingBalance(true);
  getCreditAccountDetails(customerId)
    .then((res) => {
      if (active) {
        setExistingBalance(res?.account ? res.account.balance : null);
      }
    })
    .catch(() => {
      if (active) {
        setExistingBalance(null);
      }
    })
    .finally(() => {
      if (active) {
        setCheckingBalance(false);
      }
    });

  return () => {
    active = false;
  };
}, [customerId]);

async function handleCreateCustomer(payload: CustomerPayload) {
  try {
    const created = await createCustomer(payload);
    setCustomerRefreshKey((k) => k + 1);
    setSelectedCustomer(created);
    setCustomerId(created.id);
    setCustomerName(created.name);
    setCustomerModalOpen(false);
    setSaleError(null);
    toast.success({
      title: "Customer Added",
      description: `${created.name} select ho gaye hain.`,
    });
  } catch (err: any) {
    toast.error({
      title: "Failed to add customer",
      description:
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Please try again.",
    });
  }
}

const isCredit = paymentMethod === "CREDIT";
const parsedPaidNow =
  paidAmountInput.trim() === "" ? 0 : Number(paidAmountInput);
const paidNowValid =
  Number.isFinite(parsedPaidNow) &&
  parsedPaidNow >= 0 &&
  parsedPaidNow < totals.subtotal;
const dueAmount = Math.max(
  0,
  Math.round((totals.subtotal - (Number.isFinite(parsedPaidNow) ? parsedPaidNow : 0)) * 100) / 100
);


  return (
    <div className="space-y-6">

      {/* HEADER */}
      <PageHeader
  title={
    editingSaleId
      ? "Edit Sale"
      : "Bikri (Sales)"
  }
  subtitle={
    editingSaleId
      ? "Purani sale update karein"
      : "Dukaan ki daily sale entry"
  }
/>

      <div className="flex justify-end">
  <Button
leftIcon={<History size={18}/>}

rightIcon={<ArrowRight size={16}/>}

onClick={()=>navigate("/sales/history")}
>
Sales History
</Button>


</div>


      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

  {/* LEFT SIDE - POS WORKSPACE */}
<div
  className="
    bg-white
    rounded-2xl
    border
    border-gray-200
    shadow-sm
    hover:shadow-xl
    transition-all
    duration-300

    lg:sticky
    lg:top-6

    overflow-hidden
  "
>

  {/* HEADER */}
  <div className="p-6">
    <h2 className="text-lg font-semibold">
      ➕ Sale Entry (Product Search)
    </h2>

    <p className="text-sm text-gray-500 mt-1">
      Item search karke sale me add karein
    </p>
  

  <div
className="
mt-4
h-px
bg-gradient-to-r
from-transparent
via-blue-200/70
to-transparent
"
/>

  {/* SEARCH AREA (EXPANDED FEEL) */}
  <div
  className="
    mt-6
    rounded-xl
    border
    border-gray-200
    bg-gray-50
    p-5
  "
>
    <ItemSelector onSelect={addItem} />
  </div>

  {/* QUICK SUMMARY (BALANCE UX) */}
  <div className="grid grid-cols-2 gap-4 mt-5">

    <div
  className="
    rounded-xl
    border
    bg-white
    p-4
  "
>
      <div className="text-gray-500 text-xs">Items</div>
      <div className="mt-1 text-xl font-bold text-gray-900">{totals.totalQty}</div>
    </div>

    <div
      className="
        rounded-xl
        border
        bg-white
        p-4
      "
    >
      <div className="text-gray-500 text-xs">Subtotal</div>
      <div className="mt-1 text-xl font-bold text-gray-900">₹{totals.subtotal}</div>


      </div>
    </div>

  </div>

</div>

  {/* RIGHT SIDE */}
  <div className="flex flex-col gap-4">

    {/* 👤 CUSTOMER SECTION (TOP) */}
    <div
  className="
    bg-white
    rounded-2xl
    border
    border-gray-200
    shadow-sm
    hover:shadow-lg
    transition-all
    duration-300
    p-6
  "
>

      <h2 className="text-lg font-semibold">
        👤 Customer (Optional)
      </h2>

      <p className="text-sm text-gray-500 mb-3">
        Agar customer known hai toh select karo, warna walk-in bhi allowed hai.
      </p>

      <CustomerSelector
        value={selectedCustomer}
        refreshKey={customerRefreshKey}
        onSelect={(customer) => {
          setSelectedCustomer(customer);
          setCustomerId(customer ? customer.id : null);
          setCustomerName(customer ? customer.name : null);
          if (customer) {
            setSaleError(null);
          }
        }}
      />
      {customerName && (
        <div className="mt-3 p-3 rounded-lg bg-green-50 border border-green-200">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-green-700">
                ✔ Customer Selected
              </div>
              <div className="text-lg font-bold text-green-900 mt-0.5">
                {customerName}
              </div>
            </div>
            {checkingBalance ? (
              <span className="text-xs text-gray-500">Checking khata...</span>
            ) : existingBalance !== null && existingBalance > 0 ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-right">
                <div className="text-[11px] font-medium text-rose-600">
                  Purana Bakaya
                </div>
                <div className="text-sm font-bold text-rose-700">
                  <Currency value={existingBalance} />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

    </div>

    {/* 🧾 CART SECTION (BOTTOM) */}
    <div
  className="
    bg-white
    rounded-2xl
    border
    border-gray-200
    shadow-sm
    hover:shadow-xl
    transition-all
    duration-300

    lg:sticky
    lg:top-6

    overflow-hidden
  "
>

  <div className="p-6">

      <h2 className="font-semibold mb-3">
        Current Sale
      </h2>

      {cart.length === 0 ? (
  <div
  className="
    mt-6

    flex
    flex-col
    items-center
    justify-center

    rounded-3xl

    bg-gradient-to-br
    from-slate-50
    to-blue-50/70

    py-12
    px-6

    text-center

    transition-all
    duration-300

    hover:-translate-y-0.5
    hover:shadow-md
  "
>

    <div
    className="
      mb-5

      flex
      h-16
      w-16

      items-center
      justify-center

      rounded-2xl

      bg-white

      text-3xl

      shadow-sm
    "
  >
    🛒
  </div>

  <h3 className="font-semibold text-gray-800">
    Sales Cart Empty
  </h3>


      <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
    👆 Upar se maal select karke sale shuru karein.
  </p>
    
  </div>
) : (
  <div className="space-y-3 max-h-[460px] overflow-y-auto pr-2">

    {cart.map((item) => (

      <div
        key={item.inventory_id}
        className="
          rounded-2xl
          border
          border-gray-200

          bg-white

          p-4

          transition-all
          duration-200

          hover:border-blue-200
          hover:shadow-md
        "
      >

        {/* TOP */}

        <div className="flex justify-between gap-4">

          <div className="min-w-0 flex-1">

            <h3 className="font-semibold text-gray-900 truncate">
              {item.item_name}
              {item.brand && ` (${item.brand})`}
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              {item.size || "-"} • {item.color || "-"}
            </p>

          </div>

          <div className="text-right shrink-0">

            <div className="text-xs text-gray-500">
              Item Total
            </div>

            <div className="text-xl font-bold text-blue-700">
              ₹
              {item.quantity *
                (item.custom_selling_price ??
                  item.selling_price)}
            </div>

          </div>

        </div>

        {/* PRICE */}

        <div className="mt-4">

          <div className="mt-4 flex items-center gap-3">
  <label className="text-xs font-medium text-gray-500 whitespace-nowrap">
    Custom Price (Optional)
  </label>

  <input
    type="number"
    min={0}
    placeholder={`Default ₹${item.selling_price}`}
    value={item.custom_selling_price ?? ""}
    onChange={(e) =>
      updateCustomSellingPrice(
        item.inventory_id,
        e.target.value
      )
    }
    className="
      w-40
      rounded-xl
      border
      px-3
      py-2
      text-sm
      outline-none
      focus:border-blue-500
      focus:ring-4
      focus:ring-blue-100
    "
  />
</div>

          {item.custom_selling_price != null && (
            <p className="mt-1 text-xs text-blue-600">
              Effective Price ₹
              {item.custom_selling_price}
            </p>
          )}

        </div>

        {/* BOTTOM */}

        <div className="mt-4 flex items-center justify-between">

          <div className="flex items-center gap-2">

            <button
              onClick={() =>
                decreaseQty(item.inventory_id)
              }
              className="
                h-9
                w-9

                rounded-xl
                border

                transition

                hover:bg-gray-100
              "
            >
              −
            </button>

            <div
              className="
                w-10
                text-center
                font-semibold
              "
            >
              {item.quantity}
            </div>

            <button
              onClick={() =>
                increaseQty(item.inventory_id)
              }
              className="
                h-9
                w-9

                rounded-xl
                border

                transition

                hover:bg-gray-100
              "
            >
              +
            </button>

          </div>

          <Button
            variant="secondary"
            onClick={() =>
              removeItem(item.inventory_id)
            }
            className="
              !border-red-200
              !text-red-600

              hover:!bg-red-50
            "
          >
            Remove
          </Button>

        </div>

      </div>

    ))}

  </div>
)}

      

      {saleError && (
        <div className="mt-4 p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded">
          {saleError}
        </div>
      )}

      {/* FOOTER ACTIONS */}
      {cart.length > 0 && (
        <div className="mt-6 border-t pt-5 space-y-4">

          {/* PAYMENT METHOD & TOTALS */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm text-gray-500">
                Total Items: <span className="font-semibold text-gray-800">{totals.totalQty}</span>
              </div>
              <div className="text-sm text-gray-500">
                Subtotal
              </div>
              <div className="text-2xl font-bold text-blue-700">
                ₹{totals.subtotal}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* PAYMENT METHOD */}
              <select
                value={paymentMethod}
                onChange={(e) => {
                  const next = e.target.value as PaymentMethod;
                  setPaymentMethod(next);
                  setSaleError(null);
                  if (next !== "CREDIT") {
                    setPaidAmountInput("");
                  }
                }}
                className="rounded-xl border px-4 py-2 text-sm font-medium transition hover:bg-gray-50 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="CASH">💵 CASH</option>
                <option value="UPI">📱 UPI</option>
                <option value="CREDIT">📒 Udhari (Pay Later)</option>
              </select>

              <Button
                variant="secondary"
                onClick={() => {
                  clearCart();
                  setPaidAmountInput("");
                  setPaidMethod("CASH");
                  setSaleError(null);
                }}
              >
                Clear
              </Button>

              <Button
                loading={checkoutLoading}
                disabled={isCredit && (!customerId || !paidNowValid)}
                onClick={async () => {
                  if (cart.length === 0) {
                    setSaleError("Cart empty hai.");
                    return;
                  }

                  if (isCredit) {
                    if (!customerId) {
                      setSaleError(
                        "Walk-in customer ko Udhari nahi di ja sakti. Upar se customer select karein."
                      );
                      return;
                    }
                    if (!paidNowValid) {
                      setSaleError(
                        parsedPaidNow >= totals.subtotal
                          ? "Full payment ho rahi hai. Kripya CASH ya UPI select karein."
                          : "Valid Paid Now amount daalein."
                      );
                      return;
                    }
                  }

                  const warnings = checkLossWarning();

                  if (warnings.length > 0) {
                    const confirm = window.confirm(
                      "⚠️ Loss Warning detected. Continue?"
                    );
                    if (!confirm) return;
                  }

                  try {
                    setCheckoutLoading(true);
                    setSaleError(null);

                    const result = await checkout(
                      {
                        customer_id: customerId || null,
                        payment_method: paymentMethod,
                        ...(isCredit
                          ? {
                              paid_amount: parsedPaidNow,
                              paid_method: paidMethod,
                            }
                          : {}),
                      },
                      editingSaleId
                    );

                    await loadSales();

                    if (isCredit && customerId) {
                      try {
                        const updated = await getCreditAccountDetails(customerId);
                        setExistingBalance(
                          updated?.account ? updated.account.balance : null
                        );
                      } catch {
                        // ignore refresh failure
                      }
                      setSaleSuccessMessage(
                        `Sale save ho gayi! Abhi Jama ₹${result.paid_amount ?? parsedPaidNow} • Bakaya ₹${result.due_amount ?? dueAmount} ${customerName ?? "customer"} ke Udhari khata me add ho gaya.`
                      );
                    } else {
                      setSaleSuccessMessage("Bikri successfully save ho gayi hai.");
                    }

                    setPaidAmountInput("");
                    setPaidMethod("CASH");

                    if (editingSaleId) {
                      navigate("/sales/history");
                    } else {
                      setSaleInfoOpen(true);
                    }
                  } catch (err: any) {
                    const message =
                      err?.response?.data?.error ||
                      err?.response?.data?.message ||
                      err?.message ||
                      "Sale save nahi ho saki.";
                    setSaleError(message);
                  } finally {
                    setCheckoutLoading(false);
                  }
                }}
                className="rounded-xl bg-blue-600 px-4 py-2 font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {editingSaleId ? "Update Sale" : "Save Sale"}
              </Button>
            </div>
          </div>

          {/* UDHARI / PAY LATER PANEL */}
          {isCredit && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-amber-900">
                    📒 Udhari / Bakaya Details
                  </h3>
                  <p className="text-xs text-amber-800/80 mt-0.5">
                    Customer abhi jitna de raha hai wo daalein, baaki amount uske Udhari khata (bakaya) me add ho jayega.
                  </p>
                </div>
              </div>

              {!customerId ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <div className="flex items-start gap-2">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    <span>
                      <strong>Walk-in customer ko Udhari allowed nahi hai.</strong>{" "}
                      Upar se customer select karein ya naya customer add karein.
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    leftIcon={<UserPlus size={16} />}
                    onClick={() => setCustomerModalOpen(true)}
                    className="!bg-white !border !border-red-200 !text-red-700 hover:!bg-red-100"
                  >
                    + Add Customer
                  </Button>
                </div>
              ) : (
                <>
                  {/* Existing account status */}
                  <div className="rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="text-gray-600">
                      Customer: <strong className="text-gray-900">{customerName}</strong>
                    </span>
                    {checkingBalance ? (
                      <span className="text-gray-400">Record check ho raha hai...</span>
                    ) : existingBalance !== null ? (
                      <span className="font-medium text-rose-700">
                        Purana Khata Mila • Current Bakaya: <Currency value={existingBalance} />
                      </span>
                    ) : (
                      <span className="font-medium text-emerald-700">
                        Naya Udhari Khata automatically ban jayega
                      </span>
                    )}
                  </div>

                  {/* Paid Now input + quick buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Abhi Kitna Diya? (Paid Now ₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={Math.max(0, totals.subtotal - 1)}
                        value={paidAmountInput}
                        onChange={(e) => {
                          setPaidAmountInput(e.target.value);
                          setSaleError(null);
                        }}
                        placeholder="0 (Poora Udhar)"
                        className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      />
                      <div className="mt-1.5 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setPaidAmountInput("0")}
                          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-medium text-gray-600 hover:bg-gray-100"
                        >
                          ₹0 (Poora Udhar)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPaidAmountInput(
                              String(Math.floor(totals.subtotal / 2))
                            )
                          }
                          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-medium text-gray-600 hover:bg-gray-100"
                        >
                          50% (₹{Math.floor(totals.subtotal / 2)})
                        </button>
                      </div>
                    </div>

                    {parsedPaidNow > 0 && paidNowValid && (
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Abhi diya hua paisa kaise mila?
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setPaidMethod("CASH")}
                            className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                              paidMethod === "CASH"
                                ? "border-amber-400 bg-amber-100 text-amber-900"
                                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                            }`}
                          >
                            💵 CASH
                          </button>
                          <button
                            type="button"
                            onClick={() => setPaidMethod("UPI")}
                            className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                              paidMethod === "UPI"
                                ? "border-emerald-400 bg-emerald-100 text-emerald-900"
                                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                            }`}
                          >
                            📱 UPI
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Validation note if paidNow >= total */}
                  {!paidNowValid && (
                    <p className="text-xs font-medium text-red-600">
                      {parsedPaidNow >= totals.subtotal
                        ? "Full payment ho rahi hai — iske liye CASH ya UPI select karein."
                        : "Paid amount 0 ya usse zyada hona chahiye."}
                    </p>
                  )}

                  {/* Breakdown */}
                  {paidNowValid && (
                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-amber-200 bg-white p-3 text-center">
                      <div>
                        <div className="text-[11px] text-gray-500">Abhi Jama</div>
                        <div className="text-sm font-bold text-emerald-700">
                          <Currency value={parsedPaidNow} />
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-gray-500">Is Bill ka Bakaya</div>
                        <div className="text-sm font-bold text-rose-700">
                          <Currency value={dueAmount} />
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-gray-500">Total Bakaya</div>
                        <div className="text-sm font-bold text-indigo-700">
                          <Currency value={(existingBalance || 0) + dueAmount} />
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

        </div>
      )}

      </div>

    </div>

  </div>

</div>

        {/* RECENT SALES SECTION START */}

<div
  className="
    bg-white
    rounded-2xl
    border
    border-gray-200
    shadow-sm

    hover:shadow-lg
    transition-all
    duration-300

    overflow-hidden
  "
>

  <div className="p-6">

    {/* HEADER */}

    <div className="flex items-start justify-between">

      <div>

        <h2 className="text-lg font-semibold text-gray-900">
          Recent Sales
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Last few sales recorded today
        </p>

      </div>

      <div
        className="
          rounded-full
          bg-blue-50
          px-3
          py-1

          text-xs
          font-medium
          text-blue-600
        "
      >
        {sales.length} Sales
      </div>

    </div>

    {/* DIVIDER */}

    <div
      className="
        mt-5
        h-px
        bg-gradient-to-r
        from-transparent
        via-blue-200/70
        to-transparent
      "
    />

    {/* CONTENT */}

    {salesLoading ? (

      <div className="py-8 text-center text-gray-500">
        Loading recent sales...
      </div>

    ) : sales.length === 0 ? (

      <div
        className="
          py-10

          text-center

          rounded-xl

          border-2
          border-dashed
          border-gray-200

          bg-gray-50
        "
      >
        <div className="text-lg">
          📦
        </div>

        <div className="mt-2 font-medium text-gray-700">
          No Sales Yet
        </div>

        <div className="mt-1 text-sm text-gray-500">
          Today's sales will appear here.
        </div>

      </div>

    ) : (

      <div className="mt-5 space-y-3">

        {sales.slice(0, 5).map(
          (sale: any, index: number) => (

            <div
              key={sale.id}
              className="
                flex
                items-center
                justify-between

                rounded-xl

                border
                border-gray-200

                px-4
                py-3

                transition-all
                duration-200

                hover:border-blue-200
                hover:bg-blue-50
                hover:shadow-sm
              "
            >

              <div>

                <div className="font-medium text-gray-900">
                  Sale #{index + 1}
                </div>

                <div className="mt-1 text-xs text-gray-500">
                  Payment • {sale.payment_method}
                </div>

              </div>

              <div className="text-right">

                <div
                  className="
                    text-lg
                    font-bold
                    text-blue-700
                  "
                >
                  ₹{sale.grand_total}
                </div>

              </div>

            </div>

          )
        )}

      </div>

    )}

    {/* FOOTER */}

    {sales.length > 0 && (

      <div
        className="
          mt-6

          rounded-xl

          bg-blue-50

          px-4
          py-3

          text-sm
          text-blue-700
        "
      >
        💡 Complete sales history, items and payment details are available in
        <span className="font-semibold">
          {" "}
          Sales History
        </span>.
      </div>

    )}

  </div>

</div>

{/* RECENT SALES SECTION END */}

      <ConfirmDialog
  open={saleInfoOpen}
  title={
  editingSaleId
    ? "Sale Updated"
    : "Sale Saved Successfully"
}

message={
  editingSaleId
    ? "Sale successfully update ho gayi hai."
    : saleSuccessMessage
}
  confirmText="OK"
  cancelText="Close"
  type="info"
  onCancel={() => setSaleInfoOpen(false)}
  onConfirm={() => setSaleInfoOpen(false)}
/>

      <CustomerModal
        open={customerModalOpen}
        customer={null}
        onClose={() => setCustomerModalOpen(false)}
        onSave={handleCreateCustomer}
      />

    </div>
  );
}

export default SalesPage;