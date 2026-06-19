import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  AlertTriangle,
  Wallet,
  Receipt,
  Users,
  UserCog,
  ArrowRight,
  TrendingUp,
  Droplets,
  Clock,
} from "lucide-react";
import { StatCard } from "@/components/UI/StatCard";
import { PageHeader } from "@/components/UI/PageHeader";
import { useOrderStore } from "@/store/orderStore";
import { useQuotaStore } from "@/store/quotaStore";
import { useConsumptionStore } from "@/store/consumptionStore";
import { useMaintainerStore } from "@/store/maintainerStore";
import { useCustomerStore } from "@/store/customerStore";
import { formatDateTime, formatCurrency, formatTime } from "@/utils";
import { SERVICE_TYPE_LABELS, STATUS_LABELS } from "@/types";

const quickActions = [
  { to: "/schedule", icon: CalendarDays, label: "新建派单", desc: "快速创建维护工单", gradient: "bg-gradient-to-br from-deep-500 to-aqua-500" },
  { to: "/conflicts", icon: AlertTriangle, label: "冲突处理", desc: "查看时段冲突工单", gradient: "bg-gradient-to-br from-coral-500 to-orange-500" },
  { to: "/quota", icon: Wallet, label: "额度管理", desc: "客户免费额度配置", gradient: "bg-gradient-to-br from-aqua-500 to-emerald-500" },
  { to: "/consumption", icon: Receipt, label: "账单中心", desc: "消费记录与水质报告", gradient: "bg-gradient-to-br from-violet-500 to-purple-500" },
];

export const Dashboard = () => {
  const orders = useOrderStore((s) => s.orders);
  const getAllConflicts = useOrderStore((s) => s.getAllConflicts);
  const quotas = useQuotaStore((s) => s.quotas);
  const totalRevenue = useConsumptionStore((s) => s.getTotalRevenue());
  const totalFreeServices = useConsumptionStore((s) => s.getTotalFreeServices());
  const maintainers = useMaintainerStore((s) => s.maintainers);
  const customers = useCustomerStore((s) => s.customers);

  const conflicts = useMemo(() => getAllConflicts(), [getAllConflicts]);

  const todayOrders = useMemo(() => {
    const today = new Date();
    return orders
      .filter((o) => {
        const d = new Date(o.startTime);
        return o.status !== "cancelled" && d.toDateString() === today.toDateString();
      })
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [orders]);

  const quotaUsage = useMemo(() => {
    let totalUsed = 0;
    let totalQuota = 0;
    quotas.forEach((q) => {
      totalUsed += q.usedQuota;
      totalQuota += q.monthlyFreeQuota;
    });
    return { used: totalUsed, total: totalQuota, pct: totalQuota > 0 ? Math.round((totalUsed / totalQuota) * 100) : 0 };
  }, [quotas]);

  return (
    <div>
      <PageHeader
        title="运营仪表盘"
        subtitle="实时掌握鱼缸代养服务的全链路运营数据"
      />

      <div className="grid grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={CalendarDays}
          label="今日派单"
          value={todayOrders.length}
          trend="本周活跃"
          gradient="bg-gradient-to-br from-deep-500 to-deep-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={AlertTriangle}
          label="冲突告警"
          value={conflicts.length}
          trend={conflicts.length > 0 ? "需处理" : "全部正常"}
          gradient={conflicts.length > 0 ? "bg-gradient-to-br from-coral-500 to-red-600" : "bg-gradient-to-br from-emerald-500 to-green-700"}
          iconBg="bg-white/20"
        />
        <StatCard
          icon={Wallet}
          label="额度使用率"
          value={`${quotaUsage.pct}%`}
          trend={`${quotaUsage.used}/${quotaUsage.total} 次`}
          gradient="bg-gradient-to-br from-aqua-500 to-teal-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={Receipt}
          label="累计营收"
          value={formatCurrency(totalRevenue)}
          trend={`免费服务 ${totalFreeServices} 次`}
          gradient="bg-gradient-to-br from-violet-500 to-purple-700"
          iconBg="bg-white/20"
        />
      </div>

      <div className="grid grid-cols-4 gap-6 mb-8">
        {quickActions.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className="group glass-card p-6 hover:scale-[1.02] hover:shadow-2xl transition-all duration-300"
          >
            <div className={`w-12 h-12 rounded-2xl ${action.gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
              <action.icon className="w-6 h-6 text-white" />
            </div>
            <h3 className="font-semibold text-ink-900 mb-1">{action.label}</h3>
            <p className="text-sm text-ink-500 mb-4">{action.desc}</p>
            <div className="flex items-center gap-1 text-sm text-deep-600 font-medium">
              立即前往 <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-xl font-bold text-ink-900">今日日程</h2>
              <p className="text-sm text-ink-500 mt-1">查看今日所有维护安排</p>
            </div>
            <Link to="/schedule" className="text-sm text-deep-600 font-medium hover:text-deep-700 flex items-center gap-1">
              查看全部 <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {todayOrders.length === 0 ? (
            <div className="text-center py-12 text-ink-400">
              <Droplets className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>今日暂无维护安排</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayOrders.slice(0, 5).map((order) => {
                const customer = customers.find((c) => c.id === order.customerId);
                const maintainer = maintainers.find((m) => m.id === order.maintainerId);
                return (
                  <div key={order.id} className="flex items-center gap-4 p-4 rounded-xl bg-white/60 border border-ink-100 hover:bg-white transition-colors">
                    <div className="w-16 text-center">
                      <p className="text-xs text-ink-500">{formatTime(order.startTime)}</p>
                      <p className="text-lg font-bold text-deep-600 font-display">-</p>
                      <p className="text-xs text-ink-500">{formatTime(order.endTime)}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-ink-900 truncate">{customer?.name || "未知客户"}</p>
                        <span className={`chip chip-status-${order.status === "in_progress" ? "progress" : order.status}`}>
                          {STATUS_LABELS[order.status]}
                        </span>
                        {order.isFree ? (
                          <span className="chip chip-free">免费</span>
                        ) : (
                          <span className="chip chip-paid">自费 {formatCurrency(order.fee)}</span>
                        )}
                      </div>
                      <p className="text-sm text-ink-500">
                        {SERVICE_TYPE_LABELS[order.serviceType]} · 维护师：{maintainer?.name || "未分配"}
                      </p>
                    </div>
                    <Clock className="w-5 h-5 text-ink-300" />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="glass-card p-6">
          <h2 className="font-display text-xl font-bold text-ink-900 mb-2">运营速览</h2>
          <p className="text-sm text-ink-500 mb-6">核心数据一目了然</p>

          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-ink-600">活跃维护师</span>
                <span className="font-bold text-ink-900">{maintainers.filter((m) => m.active).length}/{maintainers.length}</span>
              </div>
              <div className="h-2 bg-ink-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-deep-500 to-aqua-500 rounded-full transition-all"
                  style={{ width: maintainers.length > 0 ? `${(maintainers.filter((m) => m.active).length / maintainers.length) * 100}%` : "0%" }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-ink-600">客户总数</span>
                <span className="font-bold text-ink-900 flex items-center gap-1">
                  {customers.length}
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                </span>
              </div>
              <div className="flex gap-2 mt-2">
                {["vip", "premium", "standard"].map((tier) => {
                  const count = customers.filter((c) => c.tier === tier).length;
                  const colors: Record<string, string> = {
                    vip: "bg-gradient-to-r from-amber-400 to-yellow-500 text-white",
                    premium: "bg-gradient-to-r from-violet-500 to-purple-500 text-white",
                    standard: "bg-ink-100 text-ink-600",
                  };
                  const labels: Record<string, string> = { vip: "VIP", premium: "高级", standard: "普通" };
                  return (
                    <span key={tier} className={`chip ${colors[tier]}`}>
                      {labels[tier]} {count}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-ink-100">
              <div className="flex items-center gap-3 mb-3">
                <Users className="w-5 h-5 text-aqua-500" />
                <span className="text-sm font-medium text-ink-700">最近客户</span>
              </div>
              <div className="space-y-2">
                {customers.slice(0, 3).map((c) => (
                  <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-white/60">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-deep-400 to-aqua-500 flex items-center justify-center text-white text-sm font-semibold">
                        {c.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-ink-900">{c.name}</p>
                        <p className="text-xs text-ink-500">{c.aquariums.length} 个鱼缸</p>
                      </div>
                    </div>
                    <span className="text-xs text-ink-400">{formatDateTime(c.createdAt).slice(5, 10)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
