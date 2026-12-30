export type CreditAccount = {
  id: number;
  customer_id: number;
  customer_name?: string;
  customer_phone?: string | null;
  total_borrowed: number;
  total_paid: number;
  balance: number;
  transaction_count?: number;
  last_transaction_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type CreditTransaction = {
  id: number;
  account_id: number;
  customer_id: number;
  sale_id: number | null;
  type: "BORROWED" | "PAYMENT";
  amount: number;
  payment_method: "CASH" | "UPI" | null;
  remarks: string | null;
  created_at: string;
  sale_grand_total?: number | null;
  sale_payment_status?: string | null;
};

export type CreditSummary = {
  total_outstanding: number;
  total_borrowed: number;
  total_paid: number;
  active_accounts: number;
  total_accounts: number;
};

export type CreditAccountDetails = {
  customer: {
    id: number;
    name: string;
    phone?: string | null;
    created_at?: string;
  };
  account: CreditAccount | null;
  transactions: CreditTransaction[];
};

export type ReceivePaymentPayload = {
  customer_id: number;
  amount: number;
  payment_method: "CASH" | "UPI";
  remarks?: string;
};

export type OpeningBalancePayload = {
  customer_id: number;
  amount: number;
  remarks?: string;
};
