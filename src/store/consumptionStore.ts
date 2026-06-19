import { create } from "zustand";
import type { Consumption, WaterTest } from "@/types";
import { uid, storage } from "@/utils";

interface ConsumptionState {
  consumptions: Consumption[];
  waterTests: WaterTest[];
  loaded: boolean;
  loadConsumptions: () => void;
  addConsumption: (data: Omit<Consumption, "id" | "createdAt">) => void;
  deleteConsumption: (id: string) => void;
  getConsumptionsByCustomer: (customerId: string) => Consumption[];
  getConsumptionsByOrder: (orderId: string) => Consumption[];
  addWaterTest: (data: Omit<WaterTest, "id" | "testedAt">) => void;
  getWaterTestByOrder: (orderId: string) => WaterTest | undefined;
  getTotalRevenue: () => number;
  getTotalFreeServices: () => number;
}

const CONSUMPTION_KEY = "aqua_consumptions";
const WATER_TEST_KEY = "aqua_water_tests";

const mockConsumptions: Consumption[] = [
  { id: "cons1", orderId: "o1", customerId: "c1", type: "free_service", amount: 0, description: "免费服务 - 日常维护", createdAt: new Date(Date.now() - 86400000 * 2).toISOString() },
  { id: "cons2", orderId: "o2", customerId: "c2", type: "paid_service", amount: 298, description: "自费服务 - 深度清洁", createdAt: new Date(Date.now() - 86400000).toISOString() },
  { id: "cons3", orderId: "o3", customerId: "c3", type: "free_service", amount: 0, description: "免费服务 - 换水服务", createdAt: new Date(Date.now() - 86400000 * 3).toISOString() },
  { id: "cons4", orderId: "o7", customerId: "c2", type: "free_service", amount: 0, description: "免费服务 - 日常维护", createdAt: new Date(Date.now() - 86400000 * 4).toISOString() },
];

const mockWaterTests: WaterTest[] = [
  {
    id: "wt1",
    orderId: "o7",
    ph: 7.2,
    temperature: 26.5,
    ammonia: 0.02,
    nitrite: 0.01,
    nitrate: 20,
    note: "水质状况良好，建议每周换水20%",
    testedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
];

export const useConsumptionStore = create<ConsumptionState>((set, get) => ({
  consumptions: [],
  waterTests: [],
  loaded: false,
  loadConsumptions: () => {
    if (get().loaded) return;
    const savedC = storage.get<Consumption[]>(CONSUMPTION_KEY, []);
    const savedW = storage.get<WaterTest[]>(WATER_TEST_KEY, []);
    const consumptions = savedC.length > 0 ? savedC : mockConsumptions;
    const waterTests = savedW.length > 0 ? savedW : mockWaterTests;
    if (savedC.length === 0) storage.set(CONSUMPTION_KEY, mockConsumptions);
    if (savedW.length === 0) storage.set(WATER_TEST_KEY, mockWaterTests);
    set({ consumptions, waterTests, loaded: true });
  },
  addConsumption: (data) => {
    const item: Consumption = { ...data, id: uid(), createdAt: new Date().toISOString() };
    const next = [...get().consumptions, item];
    storage.set(CONSUMPTION_KEY, next);
    set({ consumptions: next });
  },
  deleteConsumption: (id) => {
    const next = get().consumptions.filter((c) => c.id !== id);
    storage.set(CONSUMPTION_KEY, next);
    set({ consumptions: next });
  },
  getConsumptionsByCustomer: (customerId) => get().consumptions.filter((c) => c.customerId === customerId),
  getConsumptionsByOrder: (orderId) => get().consumptions.filter((c) => c.orderId === orderId),
  addWaterTest: (data) => {
    const item: WaterTest = { ...data, id: uid(), testedAt: new Date().toISOString() };
    const next = [...get().waterTests, item];
    storage.set(WATER_TEST_KEY, next);
    set({ waterTests: next });
  },
  getWaterTestByOrder: (orderId) => get().waterTests.find((w) => w.orderId === orderId),
  getTotalRevenue: () => get().consumptions.reduce((sum, c) => sum + c.amount, 0),
  getTotalFreeServices: () => get().consumptions.filter((c) => c.type === "free_service").length,
}));
