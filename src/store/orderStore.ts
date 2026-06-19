import { create } from "zustand";
import type { Order, OrderStatus, ServiceType } from "@/types";
import { SERVICE_TYPE_FEES } from "@/types";
import { uid, storage, addMinutes, findConflictingOrders, getCurrentPeriod, isSameMonth } from "@/utils";
import { useQuotaStore } from "./quotaStore";
import { useConsumptionStore } from "./consumptionStore";

interface OrderState {
  orders: Order[];
  loaded: boolean;
  loadOrders: () => void;
  createOrder: (data: {
    customerId: string;
    maintainerId: string;
    aquariumId: string;
    serviceType: ServiceType;
    startTime: string;
    durationMinutes: number;
    note?: string;
  }) => { success: boolean; conflicts?: Order[]; message?: string };
  updateOrder: (id: string, data: Partial<Order>) => void;
  cancelOrder: (id: string) => void;
  updateStatus: (id: string, status: OrderStatus) => void;
  checkConflicts: (
    maintainerId: string,
    startTime: string,
    endTime: string,
    excludeOrderId?: string
  ) => Order[];
  getOrdersByMaintainer: (maintainerId: string) => Order[];
  getOrdersByDate: (date: Date) => Order[];
  getOrdersByCustomer: (customerId: string) => Order[];
  getAllConflicts: () => { order: Order; conflicts: Order[] }[];
}

const STORAGE_KEY = "aqua_orders";

const generateMockOrders = (): Order[] => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const mkTime = (dayOffset: number, hour: number, minute: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };
  return [
    {
      id: "o1",
      customerId: "c1",
      maintainerId: "m1",
      aquariumId: "a1",
      serviceType: "routine",
      startTime: mkTime(0, 9, 0),
      endTime: mkTime(0, 10, 30),
      status: "confirmed",
      isFree: true,
      fee: 0,
      createdAt: mkTime(-2, 10, 0),
    },
    {
      id: "o2",
      customerId: "c2",
      maintainerId: "m1",
      aquariumId: "a3",
      serviceType: "deep_clean",
      startTime: mkTime(0, 11, 0),
      endTime: mkTime(0, 13, 0),
      status: "pending",
      isFree: false,
      fee: SERVICE_TYPE_FEES.deep_clean,
      createdAt: mkTime(-1, 15, 0),
    },
    {
      id: "o3",
      customerId: "c3",
      maintainerId: "m2",
      aquariumId: "a4",
      serviceType: "water_change",
      startTime: mkTime(0, 14, 0),
      endTime: mkTime(0, 15, 30),
      status: "confirmed",
      isFree: true,
      fee: 0,
      createdAt: mkTime(-3, 9, 0),
    },
    {
      id: "o4",
      customerId: "c4",
      maintainerId: "m3",
      aquariumId: "a5",
      serviceType: "routine",
      startTime: mkTime(1, 10, 0),
      endTime: mkTime(1, 11, 30),
      status: "confirmed",
      isFree: true,
      fee: 0,
      createdAt: mkTime(-1, 11, 0),
    },
    {
      id: "o5",
      customerId: "c1",
      maintainerId: "m2",
      aquariumId: "a2",
      serviceType: "routine",
      startTime: mkTime(1, 14, 0),
      endTime: mkTime(1, 15, 0),
      status: "pending",
      isFree: true,
      fee: 0,
      createdAt: mkTime(-1, 16, 0),
    },
    {
      id: "o6",
      customerId: "c5",
      maintainerId: "m3",
      aquariumId: "a7",
      serviceType: "repair",
      startTime: mkTime(2, 9, 0),
      endTime: mkTime(2, 11, 0),
      status: "confirmed",
      isFree: false,
      fee: SERVICE_TYPE_FEES.repair,
      createdAt: mkTime(0, 8, 0),
    },
    {
      id: "o7",
      customerId: "c2",
      maintainerId: "m1",
      aquariumId: "a3",
      serviceType: "routine",
      startTime: mkTime(3, 9, 0),
      endTime: mkTime(3, 10, 0),
      status: "completed",
      isFree: true,
      fee: 0,
      note: "水质良好，鱼儿健康",
      createdAt: mkTime(-7, 10, 0),
    },
    {
      id: "o8",
      customerId: "c4",
      maintainerId: "m2",
      aquariumId: "a6",
      serviceType: "water_change",
      startTime: mkTime(4, 15, 0),
      endTime: mkTime(4, 16, 30),
      status: "pending",
      isFree: false,
      fee: SERVICE_TYPE_FEES.water_change,
      createdAt: mkTime(-1, 14, 0),
    },
    {
      id: "o9",
      customerId: "c1",
      maintainerId: "m1",
      aquariumId: "a1",
      serviceType: "routine",
      startTime: mkTime(0, 15, 0),
      endTime: mkTime(0, 16, 0),
      status: "cancelled",
      isFree: true,
      fee: 0,
      createdAt: mkTime(-2, 11, 0),
    },
  ];
};

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  loaded: false,
  loadOrders: () => {
    if (get().loaded) return;
    const saved = storage.get<Order[]>(STORAGE_KEY, []);
    const data = saved.length > 0 ? saved : generateMockOrders();
    if (saved.length === 0) storage.set(STORAGE_KEY, data);
    set({ orders: data, loaded: true });
  },
  createOrder: (data) => {
    const endTime = addMinutes(data.startTime, data.durationMinutes);
    const conflicts = findConflictingOrders(get().orders, data.maintainerId, data.startTime, endTime);
    if (conflicts.length > 0) {
      return { success: false, conflicts, message: "该时段与现有派单冲突" };
    }
    const quotaStore = useQuotaStore.getState();
    const consumptionStore = useConsumptionStore.getState();
    const isFree = quotaStore.checkQuotaAvailable(data.customerId);
    let usedFree = false;
    if (isFree) {
      usedFree = quotaStore.useQuota(data.customerId);
    }
    const fee = usedFree ? 0 : SERVICE_TYPE_FEES[data.serviceType];
    const newOrder: Order = {
      id: uid(),
      customerId: data.customerId,
      maintainerId: data.maintainerId,
      aquariumId: data.aquariumId,
      serviceType: data.serviceType,
      startTime: data.startTime,
      endTime,
      status: "confirmed",
      isFree: usedFree,
      fee,
      note: data.note,
      createdAt: new Date().toISOString(),
    };
    const next = [...get().orders, newOrder];
    storage.set(STORAGE_KEY, next);
    set({ orders: next });
    consumptionStore.addConsumption({
      orderId: newOrder.id,
      customerId: data.customerId,
      type: usedFree ? "free_service" : "paid_service",
      amount: fee,
      description: usedFree ? `免费服务 - ${data.serviceType}` : `自费服务 - ${data.serviceType}`,
    });
    return { success: true };
  },
  updateOrder: (id, data) => {
    const next = get().orders.map((o) => (o.id === id ? { ...o, ...data } : o));
    storage.set(STORAGE_KEY, next);
    set({ orders: next });
  },
  cancelOrder: (id) => {
    const order = get().orders.find((o) => o.id === id);
    if (!order) return;
    if (order.isFree && isSameMonth(order.startTime, getCurrentPeriod())) {
      useQuotaStore.getState().refundQuota(order.customerId);
    }
    const next = get().orders.map((o) =>
      o.id === id ? { ...o, status: "cancelled" as OrderStatus } : o
    );
    storage.set(STORAGE_KEY, next);
    set({ orders: next });
  },
  updateStatus: (id, status) => {
    const next = get().orders.map((o) => (o.id === id ? { ...o, status } : o));
    storage.set(STORAGE_KEY, next);
    set({ orders: next });
  },
  checkConflicts: (maintainerId, startTime, endTime, excludeOrderId) => {
    return findConflictingOrders(get().orders, maintainerId, startTime, endTime, excludeOrderId);
  },
  getOrdersByMaintainer: (maintainerId) => {
    return get().orders.filter((o) => o.maintainerId === maintainerId);
  },
  getOrdersByDate: (date) => {
    return get().orders.filter((o) => {
      const d = new Date(o.startTime);
      return d.getFullYear() === date.getFullYear() && d.getMonth() === date.getMonth() && d.getDate() === date.getDate();
    });
  },
  getOrdersByCustomer: (customerId) => {
    return get().orders.filter((o) => o.customerId === customerId);
  },
  getAllConflicts: () => {
    const activeOrders = get().orders.filter((o) => o.status !== "cancelled");
    const result: { order: Order; conflicts: Order[] }[] = [];
    const checked = new Set<string>();
    for (const order of activeOrders) {
      if (checked.has(order.id)) continue;
      const conflicts = findConflictingOrders(activeOrders, order.maintainerId, order.startTime, order.endTime, order.id);
      if (conflicts.length > 0) {
        result.push({ order, conflicts });
        checked.add(order.id);
        conflicts.forEach((c) => checked.add(c.id));
      }
    }
    return result;
  },
}));
