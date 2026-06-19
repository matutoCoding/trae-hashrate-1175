export type CustomerTier = "standard" | "premium" | "vip";

export type AquariumType = "freshwater" | "saltwater" | "planted";

export type OrderStatus = "pending" | "confirmed" | "in_progress" | "completed" | "cancelled";

export type ServiceType = "routine" | "deep_clean" | "water_change" | "repair" | "emergency";

export type ConsumptionType = "free_service" | "paid_service" | "material";

export interface Aquarium {
  id: string;
  name: string;
  capacity: number;
  type: AquariumType;
  note?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  tier: CustomerTier;
  aquariums: Aquarium[];
  createdAt: string;
}

export interface Maintainer {
  id: string;
  name: string;
  phone: string;
  skills: string[];
  workStartTime: string;
  workEndTime: string;
  active: boolean;
}

export interface Order {
  id: string;
  customerId: string;
  maintainerId: string;
  aquariumId: string;
  serviceType: ServiceType;
  startTime: string;
  endTime: string;
  status: OrderStatus;
  isFree: boolean;
  fee: number;
  note?: string;
  createdAt: string;
}

export interface WaterTest {
  id: string;
  orderId: string;
  ph: number;
  temperature: number;
  ammonia: number;
  nitrite: number;
  nitrate: number;
  note?: string;
  testedAt: string;
}

export interface Quota {
  id: string;
  customerId: string;
  monthlyFreeQuota: number;
  usedQuota: number;
  period: string;
  lastResetAt: string;
}

export interface QuotaResetLog {
  id: string;
  quotaId: string;
  previousUsed: number;
  resetTo: number;
  resetAt: string;
}

export interface Consumption {
  id: string;
  orderId: string;
  customerId: string;
  type: ConsumptionType;
  amount: number;
  description: string;
  createdAt: string;
}

export interface TimeConflict {
  orderId: string;
  conflictingOrderId: string;
  maintainerId: string;
  startTime: string;
  endTime: string;
}

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  routine: "日常维护",
  deep_clean: "深度清洁",
  water_change: "换水服务",
  repair: "设备维修",
  emergency: "紧急处理",
};

export const SERVICE_TYPE_FEES: Record<ServiceType, number> = {
  routine: 128,
  deep_clean: 298,
  water_change: 168,
  repair: 198,
  emergency: 398,
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "待确认",
  confirmed: "已确认",
  in_progress: "进行中",
  completed: "已完成",
  cancelled: "已取消",
};

export const TIER_LABELS: Record<CustomerTier, string> = {
  standard: "普通客户",
  premium: "高级客户",
  vip: "VIP客户",
};

export const TIER_QUOTA: Record<CustomerTier, number> = {
  standard: 2,
  premium: 4,
  vip: 8,
};

export const AQUARIUM_TYPE_LABELS: Record<AquariumType, string> = {
  freshwater: "淡水缸",
  saltwater: "海水缸",
  planted: "水草缸",
};
