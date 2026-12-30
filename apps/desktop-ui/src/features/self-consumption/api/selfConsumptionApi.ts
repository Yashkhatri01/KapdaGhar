import api from "../../../config/api";
import type {
  CreateSelfConsumptionPayload,
  CreateSelfConsumptionResponse,
  SelfConsumption,
  SelfConsumptionItem,
} from "../types/selfConsumption";

export async function createSelfConsumption(
  payload: CreateSelfConsumptionPayload
): Promise<CreateSelfConsumptionResponse> {
  const res = await api.post("/self-consumptions", payload);
  return res.data.data;
}

export async function getSelfConsumptions(): Promise<SelfConsumption[]> {
  const res = await api.get("/self-consumptions");
  return res.data.data;
}

export async function getSelfConsumptionItems(
  id: number
): Promise<SelfConsumptionItem[]> {
  const res = await api.get(`/self-consumptions/${id}/items`);
  return res.data.data;
}
