import api from "../../../config/api";
import type {
  CreditAccount,
  CreditAccountDetails,
  CreditSummary,
  OpeningBalancePayload,
  ReceivePaymentPayload,
} from "../types/creditAccount";

export async function getCreditAccounts(params?: {
  search?: string;
  status?: "ALL" | "DUE" | "CLEARED";
}): Promise<CreditAccount[]> {
  const res = await api.get("/credit-accounts", { params });
  return res.data.data;
}

export async function getCreditSummary(): Promise<CreditSummary> {
  const res = await api.get("/credit-accounts/summary");
  return res.data.data;
}

export async function getCreditAccountDetails(
  customerId: number
): Promise<CreditAccountDetails> {
  const res = await api.get(`/credit-accounts/${customerId}`);
  return res.data.data;
}

export async function receiveCreditPayment(payload: ReceivePaymentPayload) {
  const res = await api.post("/credit-accounts/payments", payload);
  return res.data.data;
}

export async function addOpeningBalance(payload: OpeningBalancePayload) {
  const res = await api.post("/credit-accounts/opening-balance", payload);
  return res.data.data;
}
