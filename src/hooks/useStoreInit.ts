import { useEffect } from "react";
import { useMaintainerStore } from "@/store/maintainerStore";
import { useCustomerStore } from "@/store/customerStore";
import { useOrderStore } from "@/store/orderStore";
import { useQuotaStore } from "@/store/quotaStore";
import { useConsumptionStore } from "@/store/consumptionStore";

export const useStoreInit = () => {
  const loadMaintainers = useMaintainerStore((s) => s.loadMaintainers);
  const loadCustomers = useCustomerStore((s) => s.loadCustomers);
  const loadOrders = useOrderStore((s) => s.loadOrders);
  const loadQuotas = useQuotaStore((s) => s.loadQuotas);
  const loadConsumptions = useConsumptionStore((s) => s.loadConsumptions);

  useEffect(() => {
    loadMaintainers();
    loadCustomers();
    loadOrders();
    loadQuotas();
    loadConsumptions();
  }, [loadMaintainers, loadCustomers, loadOrders, loadQuotas, loadConsumptions]);
};
