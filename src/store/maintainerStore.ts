import { create } from "zustand";
import type { Maintainer } from "@/types";
import { uid, storage } from "@/utils";

interface MaintainerState {
  maintainers: Maintainer[];
  loaded: boolean;
  loadMaintainers: () => void;
  addMaintainer: (data: Omit<Maintainer, "id">) => void;
  updateMaintainer: (id: string, data: Partial<Maintainer>) => void;
  deleteMaintainer: (id: string) => void;
  toggleActive: (id: string) => void;
}

const STORAGE_KEY = "aqua_maintainers";

const mockMaintainers: Maintainer[] = [
  {
    id: "m1",
    name: "张海潮",
    phone: "138****2345",
    skills: ["淡水缸", "水草缸", "海水缸"],
    workStartTime: "09:00",
    workEndTime: "18:00",
    active: true,
  },
  {
    id: "m2",
    name: "李水生",
    phone: "139****6789",
    skills: ["海水缸", "珊瑚礁"],
    workStartTime: "08:00",
    workEndTime: "17:00",
    active: true,
  },
  {
    id: "m3",
    name: "王清泉",
    phone: "137****0123",
    skills: ["淡水缸", "水草造景", "设备维修"],
    workStartTime: "10:00",
    workEndTime: "19:00",
    active: true,
  },
  {
    id: "m4",
    name: "陈碧波",
    phone: "136****4567",
    skills: ["大型鱼缸", "水质检测", "疾病治疗"],
    workStartTime: "09:00",
    workEndTime: "18:00",
    active: false,
  },
];

export const useMaintainerStore = create<MaintainerState>((set, get) => ({
  maintainers: [],
  loaded: false,
  loadMaintainers: () => {
    if (get().loaded) return;
    const saved = storage.get<Maintainer[]>(STORAGE_KEY, []);
    const data = saved.length > 0 ? saved : mockMaintainers;
    if (saved.length === 0) storage.set(STORAGE_KEY, mockMaintainers);
    set({ maintainers: data, loaded: true });
  },
  addMaintainer: (data) => {
    const newItem: Maintainer = { ...data, id: uid() };
    const next = [...get().maintainers, newItem];
    storage.set(STORAGE_KEY, next);
    set({ maintainers: next });
  },
  updateMaintainer: (id, data) => {
    const next = get().maintainers.map((m) => (m.id === id ? { ...m, ...data } : m));
    storage.set(STORAGE_KEY, next);
    set({ maintainers: next });
  },
  deleteMaintainer: (id) => {
    const next = get().maintainers.filter((m) => m.id !== id);
    storage.set(STORAGE_KEY, next);
    set({ maintainers: next });
  },
  toggleActive: (id) => {
    const next = get().maintainers.map((m) => (m.id === id ? { ...m, active: !m.active } : m));
    storage.set(STORAGE_KEY, next);
    set({ maintainers: next });
  },
}));
