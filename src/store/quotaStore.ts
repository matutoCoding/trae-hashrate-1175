import { create } from "zustand";
import type { Quota, QuotaResetLog } from "@/types";
import { TIER_QUOTA } from "@/types";
import { uid, storage, getCurrentPeriod } from "@/utils";
import { useCustomerStore } from "./customerStore";

interface QuotaState {
  quotas: Quota[];
  resetLogs: QuotaResetLog[];
  loaded: boolean;
  loadQuotas: () => void;
  getOrCreateQuota: (customerId: string) => Quota;
  useQuota: (customerId: string) => boolean;
  refundQuota: (customerId: string) => void;
  checkQuotaAvailable: (customerId: string) => boolean;
  resetMonthlyQuotas: () => void;
  setMonthlyQuota: (customerId: string, quota: number) => void;
}

const QUOTA_KEY = "aqua_quotas";
const LOG_KEY = "aqua_quota_logs";

const generateMockQuotas = (): Quota[] => {
  const customers = useCustomerStore.getState().customers;
  const period = getCurrentPeriod();
  return customers.map((c, idx) => ({
    id: `q${idx + 1}`,
    customerId: c.id,
    monthlyFreeQuota: TIER_QUOTA[c.tier],
    usedQuota: idx % 3 === 0 ? 1 : idx % 3 === 1 ? 2 : 0,
    period,
    lastResetAt: new Date().toISOString(),
  }));
};

export const useQuotaStore = create<QuotaState>((set, get) => ({
  quotas: [],
  resetLogs: [],
  loaded: false,
  loadQuotas: () => {
    if (get().loaded) return;
    const customers = useCustomerStore.getState();
    if (!customers.loaded) customers.loadCustomers();

    const savedQuotas = storage.get<Quota[]>(QUOTA_KEY, []);
    const savedLogs = storage.get<QuotaResetLog[]>(LOG_KEY, []);
    const quotas = savedQuotas.length > 0 ? savedQuotas : generateMockQuotas();
    if (savedQuotas.length === 0) storage.set(QUOTA_KEY, quotas);

    const currentPeriod = getCurrentPeriod();
    const needsReset = quotas.some((q) => q.period !== currentPeriod);
    if (needsReset) {
      const resetQuotas = quotas.map((q) => {
        const customer = useCustomerStore.getState().customers.find((c) => c.id === q.customerId);
        const monthlyQuota = customer ? TIER_QUOTA[customer.tier] : q.monthlyFreeQuota;
        return { ...q, usedQuota: 0, period: currentPeriod, lastResetAt: new Date().toISOString(), monthlyFreeQuota: monthlyQuota };
      });
      storage.set(QUOTA_KEY, resetQuotas);
      set({ quotas: resetQuotas, resetLogs: savedLogs, loaded: true });
    } else {
      set({ quotas, resetLogs: savedLogs, loaded: true });
    }
  },
  getOrCreateQuota: (customerId) => {
    let quota = get().quotas.find((q) => q.customerId === customerId);
    if (!quota) {
      const customer = useCustomerStore.getState().customers.find((c) => c.id === customerId);
      const monthlyQuota = customer ? TIER_QUOTA[customer.tier] : 2;
      quota = {
        id: uid(),
        customerId,
        monthlyFreeQuota: monthlyQuota,
        usedQuota: 0,
        period: getCurrentPeriod(),
        lastResetAt: new Date().toISOString(),
      };
      const next = [...get().quotas, quota];
      storage.set(QUOTA_KEY, next);
      set({ quotas: next });
    }
    return quota;
  },
  useQuota: (customerId) => {
    const quota = get().getOrCreateQuota(customerId);
    if (quota.usedQuota >= quota.monthlyFreeQuota) return false;
    const next = get().quotas.map((q) =>
      q.id === quota.id ? { ...q, usedQuota: q.usedQuota + 1 } : q
    );
    storage.set(QUOTA_KEY, next);
    set({ quotas: next });
    return true;
  },
  refundQuota: (customerId) => {
    const quota = get().quotas.find((q) => q.customerId === customerId && q.period === getCurrentPeriod());
    if (quota && quota.usedQuota > 0) {
      const next = get().quotas.map((q) =>
        q.id === quota.id ? { ...q, usedQuota: q.usedQuota - 1 } : q
      );
      storage.set(QUOTA_KEY, next);
      set({ quotas: next });
    }
  },
  checkQuotaAvailable: (customerId) => {
    const quota = get().getOrCreateQuota(customerId);
    return quota.usedQuota < quota.monthlyFreeQuota;
  },
  resetMonthlyQuotas: () => {
    const currentPeriod = getCurrentPeriod();
    const newLogs: QuotaResetLog[] = [];
    const next = get().quotas.map((q) => {
      if (q.period === currentPeriod) return q;
      const customer = useCustomerStore.getState().customers.find((c) => c.id === q.customerId);
      const monthlyQuota = customer ? TIER_QUOTA[customer.tier] : q.monthlyFreeQuota;
      newLogs.push({
        id: uid(),
        quotaId: q.id,
        previousUsed: q.usedQuota,
        resetTo: monthlyQuota,
        resetAt: new Date().toISOString(),
      });
      return { ...q, usedQuota: 0, period: currentPeriod, lastResetAt: new Date().toISOString(), monthlyFreeQuota: monthlyQuota };
    });
    const allLogs = [...get().resetLogs, ...newLogs];
    storage.set(QUOTA_KEY, next);
    storage.set(LOG_KEY, allLogs);
    set({ quotas: next, resetLogs: allLogs });
  },
  setMonthlyQuota: (customerId, quota) => {
    const existing = get().quotas.find((q) => q.customerId === customerId);
    if (existing) {
      const next = get().quotas.map((q) =>
        q.id === existing.id ? { ...q, monthlyFreeQuota: quota } : q
      );
      storage.set(QUOTA_KEY, next);
      set({ quotas: next });
    }
  },
}));
