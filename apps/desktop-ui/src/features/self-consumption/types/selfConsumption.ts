export type SelfConsumption = {
  id: number;
  total_cost: number;
  remarks: string | null;
  created_at: string;
};

export type SelfConsumptionItem = {
  id: number;
  self_consumption_id: number;
  inventory_id: number;
  quantity: number;
  unit_cost: number;
  total: number;
};

export type SelfConsumptionCartItem = {
  inventory_id: number;
  item_name: string;
  brand?: string;
  category?: string;
  size?: string;
  color?: string;
  stock: number;
  unit_cost: number;
  quantity: number;
};

export type CreateSelfConsumptionPayload = {
  remarks?: string | null;
  items: {
    inventory_id: number;
    quantity: number;
  }[];
};

export type CreateSelfConsumptionResponse = {
  self_consumption_id: number;
  total_cost: number;
};
