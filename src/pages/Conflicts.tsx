import { useMemo, useState } from "react";
import { AlertTriangle, RefreshCw, XCircle, CalendarClock, Users, UserCheck } from "lucide-react";
import { PageHeader } from "@/components/UI/PageHeader";
import { StatCard } from "@/components/UI/StatCard";
import { useOrderStore } from "@/store/orderStore";
import { useCustomerStore } from "@/store/customerStore";
import { useMaintainerStore } from "@/store/maintainerStore";
import { formatDateTime, formatTime, formatCurrency } from "@/utils";
import { SERVICE_TYPE_LABELS, STATUS_LABELS } from "@/types";
import type { Order } from "@/types";

interface ConflictGroup {
  order1: Order;
  order2: Order;
  maintainerId: string;
}

export const Conflicts = () => {
  const [refreshKey, setRefreshKey] = useState(0);
  const orders = useOrderStore((s) => s.orders);
  const getAllConflicts = useOrderStore((s) => s.getAllConflicts);
  const cancelOrder = useOrderStore((s) => s.cancelOrder);
  const updateOrder = useOrderStore((s) => s.updateOrder);
  const customers = useCustomerStore((s) => s.customers);
  const maintainers = useMaintainerStore((s) => s.maintainers);

  const conflictGroups = useMemo<ConflictGroup[]>(() => {
    const conflicts = getAllConflicts();
    const groups: ConflictGroup[] = [];
    for (const group of conflicts) {
      for (const conflict of group.conflicts) {
        groups.push({
          order1: group.order,
          order2: conflict,
          maintainerId: group.order.maintainerId,
        });
      }
    }
    return groups;
  }, [getAllConflicts, refreshKey, orders]);

  const stats = useMemo(() => {
    const maintainerIds = new Set<string>();
    const customerIds = new Set<string>();
    conflictGroups.forEach((g) => {
      maintainerIds.add(g.maintainerId);
      customerIds.add(g.order1.customerId);
      customerIds.add(g.order2.customerId);
    });
    return {
      totalConflicts: conflictGroups.length,
      maintainerCount: maintainerIds.size,
      customerCount: customerIds.size,
    };
  }, [conflictGroups]);

  const handleRefresh = () => {
    setRefreshKey((k) => k + 1);
  };

  const handleCancelOrder = (orderId: string) => {
    cancelOrder(orderId);
  };

  const handleReschedule = (group: ConflictGroup) => {
    const duration1 = new Date(group.order1.endTime).getTime() - new Date(group.order1.startTime).getTime();
    const newStart = new Date(group.order2.endTime);
    newStart.setMinutes(newStart.getMinutes() + 30);
    const newEnd = new Date(newStart.getTime() + duration1);
    updateOrder(group.order1.id, {
      startTime: newStart.toISOString(),
      endTime: newEnd.toISOString(),
    });
  };

  const getCustomerName = (customerId: string) => {
    return customers.find((c) => c.id === customerId)?.name || "未知客户";
  };

  const getMaintainerName = (maintainerId: string) => {
    return maintainers.find((m) => m.id === maintainerId)?.name || "未知维护师";
  };

  const getConflictTimeRange = (order1: Order, order2: Order) => {
    const start = new Date(Math.max(new Date(order1.startTime).getTime(), new Date(order2.startTime).getTime()));
    const end = new Date(Math.min(new Date(order1.endTime).getTime(), new Date(order2.endTime).getTime()));
    return `${formatDateTime(start.toISOString())} - ${formatTime(end.toISOString())}`;
  };

  return (
    <div>
      <PageHeader
        title="冲突校验"
        subtitle="扫描所有维护工单，检测并处理同一维护师的时段冲突"
        actions={
          <button onClick={handleRefresh} className="btn-secondary">
            <RefreshCw className="w-4 h-4" />
            刷新检测
          </button>
        }
      />

      <div className="grid grid-cols-3 gap-6 mb-8">
        <StatCard
          icon={AlertTriangle}
          label="冲突总数"
          value={stats.totalConflicts}
          trend={stats.totalConflicts > 0 ? "待处理" : "全部正常"}
          gradient={stats.totalConflicts > 0 ? "bg-gradient-to-br from-coral-500 to-red-600" : "bg-gradient-to-br from-emerald-500 to-green-700"}
          iconBg="bg-white/20"
        />
        <StatCard
          icon={UserCheck}
          label="涉及维护师"
          value={stats.maintainerCount}
          gradient="bg-gradient-to-br from-deep-500 to-deep-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={Users}
          label="涉及客户"
          value={stats.customerCount}
          gradient="bg-gradient-to-br from-aqua-500 to-teal-700"
          iconBg="bg-white/20"
        />
      </div>

      {conflictGroups.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-aqua-100 flex items-center justify-center">
            <UserCheck className="w-12 h-12 text-aqua-500" />
          </div>
          <h3 className="font-display text-2xl font-bold text-ink-900 mb-2">暂无冲突</h3>
          <p className="text-ink-500">所有维护师的工单安排合理，未发现时段冲突</p>
        </div>
      ) : (
        <div className="space-y-6">
          {conflictGroups.map((group, index) => {
            const maintainer = maintainers.find((m) => m.id === group.maintainerId);
            return (
              <div key={`${group.order1.id}-${group.order2.id}-${index}`} className="glass-card p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center">
                      <AlertTriangle className="w-6 h-6 text-red-500" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-ink-900 text-lg">
                        维护师冲突：{maintainer?.name || "未知维护师"}
                      </h3>
                      <p className="text-sm text-ink-500 flex items-center gap-1 mt-0.5">
                        <CalendarClock className="w-4 h-4" />
                        冲突时段：{getConflictTimeRange(group.order1, group.order2)}
                      </p>
                    </div>
                  </div>
                  <span className="chip chip-conflict">时段冲突</span>
                </div>

                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div className="rounded-xl border-2 border-red-200 bg-red-50/50 p-5">
                    <div className="flex items-center justify-between mb-4">
                      <span className="chip chip-status-pending">订单 1</span>
                      <span className={`chip chip-status-${group.order1.status === "in_progress" ? "progress" : group.order1.status}`}>
                        {STATUS_LABELS[group.order1.status]}
                      </span>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-start gap-2">
                        <Users className="w-4 h-4 text-ink-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-ink-400">客户</p>
                          <p className="font-medium text-ink-900">{getCustomerName(group.order1.customerId)}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <CalendarClock className="w-4 h-4 text-ink-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-ink-400">服务类型</p>
                          <p className="font-medium text-ink-900">{SERVICE_TYPE_LABELS[group.order1.serviceType]}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <RefreshCw className="w-4 h-4 text-ink-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-ink-400">时间</p>
                          <p className="font-medium text-ink-900">
                            {formatDateTime(group.order1.startTime)} - {formatTime(group.order1.endTime)}
                          </p>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-red-100">
                        <p className="text-sm">
                          {group.order1.isFree ? (
                            <span className="chip chip-free">免费</span>
                          ) : (
                            <span className="chip chip-paid">自费 {formatCurrency(group.order1.fee)}</span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border-2 border-red-200 bg-red-50/50 p-5">
                    <div className="flex items-center justify-between mb-4">
                      <span className="chip chip-status-confirmed">订单 2</span>
                      <span className={`chip chip-status-${group.order2.status === "in_progress" ? "progress" : group.order2.status}`}>
                        {STATUS_LABELS[group.order2.status]}
                      </span>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-start gap-2">
                        <Users className="w-4 h-4 text-ink-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-ink-400">客户</p>
                          <p className="font-medium text-ink-900">{getCustomerName(group.order2.customerId)}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <CalendarClock className="w-4 h-4 text-ink-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-ink-400">服务类型</p>
                          <p className="font-medium text-ink-900">{SERVICE_TYPE_LABELS[group.order2.serviceType]}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <RefreshCw className="w-4 h-4 text-ink-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-ink-400">时间</p>
                          <p className="font-medium text-ink-900">
                            {formatDateTime(group.order2.startTime)} - {formatTime(group.order2.endTime)}
                          </p>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-red-100">
                        <p className="text-sm">
                          {group.order2.isFree ? (
                            <span className="chip chip-free">免费</span>
                          ) : (
                            <span className="chip chip-paid">自费 {formatCurrency(group.order2.fee)}</span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-ink-100">
                  <button onClick={() => handleCancelOrder(group.order1.id)} className="btn-secondary">
                    <XCircle className="w-4 h-4" />
                    取消订单 1
                  </button>
                  <button onClick={() => handleCancelOrder(group.order2.id)} className="btn-secondary">
                    <XCircle className="w-4 h-4" />
                    取消订单 2
                  </button>
                  <button onClick={() => handleReschedule(group)} className="btn-primary">
                    <CalendarClock className="w-4 h-4" />
                    一键改期
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
