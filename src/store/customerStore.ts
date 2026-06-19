import { create } from "zustand";
import type { Customer, Aquarium } from "@/types";
import { uid, storage } from "@/utils";

interface CustomerState {
  customers: Customer[];
  loaded: boolean;
  loadCustomers: () => void;
  addCustomer: (data: Omit<Customer, "id" | "createdAt">) => void;
  updateCustomer: (id: string, data: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;
  addAquarium: (customerId: string, data: Omit<Aquarium, "id">) => void;
  updateAquarium: (customerId: string, aquariumId: string, data: Partial<Aquarium>) => void;
  deleteAquarium: (customerId: string, aquariumId: string) => void;
}

const STORAGE_KEY = "aqua_customers";

const mockCustomers: Customer[] = [
  {
    id: "c1",
    name: "刘海洋",
    phone: "130****1111",
    address: "海景花园 A 栋 1203",
    tier: "vip",
    aquariums: [
      { id: "a1", name: "客厅大缸", capacity: 300, type: "saltwater", note: "珊瑚礁岩造景" },
      { id: "a2", name: "书房小草缸", capacity: 60, type: "planted" },
    ],
    createdAt: "2025-06-15T10:00:00.000Z",
  },
  {
    id: "c2",
    name: "周小鱼",
    phone: "131****2222",
    address: "龙湖小区 5 栋 801",
    tier: "premium",
    aquariums: [
      { id: "a3", name: "客厅龙鱼缸", capacity: 500, type: "freshwater", note: "三条红龙" },
    ],
    createdAt: "2025-08-20T14:30:00.000Z",
  },
  {
    id: "c3",
    name: "赵碧波",
    phone: "132****3333",
    address: "翠湖天地 3 栋 502",
    tier: "standard",
    aquariums: [
      { id: "a4", name: "阳台缸", capacity: 120, type: "freshwater" },
    ],
    createdAt: "2025-11-10T09:15:00.000Z",
  },
  {
    id: "c4",
    name: "孙观澜",
    phone: "133****4444",
    address: "滨江一号 2 栋 1801",
    tier: "premium",
    aquariums: [
      { id: "a5", name: "公司前台海缸", capacity: 800, type: "saltwater", note: "公司商用" },
      { id: "a6", name: "家用淡水缸", capacity: 150, type: "freshwater" },
    ],
    createdAt: "2026-01-05T16:45:00.000Z",
  },
  {
    id: "c5",
    name: "林清溪",
    phone: "134****5555",
    address: "山水间 12 栋 301",
    tier: "standard",
    aquariums: [
      { id: "a7", name: "水草造景缸", capacity: 90, type: "planted" },
    ],
    createdAt: "2026-03-12T11:20:00.000Z",
  },
];

export const useCustomerStore = create<CustomerState>((set, get) => ({
  customers: [],
  loaded: false,
  loadCustomers: () => {
    if (get().loaded) return;
    const saved = storage.get<Customer[]>(STORAGE_KEY, []);
    const data = saved.length > 0 ? saved : mockCustomers;
    if (saved.length === 0) storage.set(STORAGE_KEY, mockCustomers);
    set({ customers: data, loaded: true });
  },
  addCustomer: (data) => {
    const newItem: Customer = { ...data, id: uid(), createdAt: new Date().toISOString() };
    const next = [...get().customers, newItem];
    storage.set(STORAGE_KEY, next);
    set({ customers: next });
  },
  updateCustomer: (id, data) => {
    const next = get().customers.map((c) => (c.id === id ? { ...c, ...data } : c));
    storage.set(STORAGE_KEY, next);
    set({ customers: next });
  },
  deleteCustomer: (id) => {
    const next = get().customers.filter((c) => c.id !== id);
    storage.set(STORAGE_KEY, next);
    set({ customers: next });
  },
  addAquarium: (customerId, data) => {
    const newAquarium: Aquarium = { ...data, id: uid() };
    const next = get().customers.map((c) =>
      c.id === customerId ? { ...c, aquariums: [...c.aquariums, newAquarium] } : c
    );
    storage.set(STORAGE_KEY, next);
    set({ customers: next });
  },
  updateAquarium: (customerId, aquariumId, data) => {
    const next = get().customers.map((c) =>
      c.id === customerId
        ? {
            ...c,
            aquariums: c.aquariums.map((a) => (a.id === aquariumId ? { ...a, ...data } : a)),
          }
        : c
    );
    storage.set(STORAGE_KEY, next);
    set({ customers: next });
  },
  deleteAquarium: (customerId, aquariumId) => {
    const next = get().customers.map((c) =>
      c.id === customerId ? { ...c, aquariums: c.aquariums.filter((a) => a.id !== aquariumId) } : c
    );
    storage.set(STORAGE_KEY, next);
    set({ customers: next });
  },
}));
