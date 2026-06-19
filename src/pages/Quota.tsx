import { useState, useMemo } from "react";
import {
  Wallet,
  RefreshCw,
  Edit3,
  RotateCcw,
  History,
  TrendingUp,
  Gift,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/UI/PageHeader";
import { StatCard } from "@/components/UI/StatCard";
import { Modal } from "@/components/UI/Modal";
import { useCustomerStore } from "@/store/customerStore";
import { useQuotaStore } from "@/store/quotaStore";
import { formatDateTime } from "@/utils";
import { TIER_LABELS } from "@/types";

export const Quota = () => {
  const customers = useCustomerStore((s) => s.customers);
  const quotas = useQuotaStore((s) => s.quotas);
  const resetLogs = useQuotaStore((s) => s.resetLogs);
  const resetMonthlyQuotas = useQuotaStore((s) => s.resetMonthlyQuotas);
  const setMonthlyQuota = useQuotaStore((s) => s.setMonthlyQuota);
  const getOrCreateQuota = useQuotaStore((s) => s.getOrCreateQuota);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [newQuotaValue, setNewQuotaValue] = useState(4);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const stats = useMemo(() => {
    let totalQuota = 0;
    let totalUsed = 0;
    quotas.forEach((q) => {
      totalQuota += q.monthlyFreeQuota;
      totalUsed += q.usedQuota;
    });
    return {
      totalQuota,
      totalUsed,
      remaining: totalQuota - totalUsed,
      resetCount: resetLogs.length,
    };
  }, [quotas, resetLogs]);

  const customerQuotas = useMemo(() => {
    return customers.map((c) => {
      const q = quotas.find((qu) => qu.customerId === c.id) || getOrCreateQuota(c.id);
      const pct = q.monthlyFreeQuota > 0 ? (q.usedQuota / q.monthlyFreeQuota) * 100 : 0;
      let statusColor = "from-emerald-400 to-green-500";
      let statusLabel = "正常";
      if (pct >= 100) {
        statusColor = "from-red-400 to-rose-500";
        statusLabel = "已用完";
      } else if (pct >= 70) {
        statusColor = "from-amber-400 to-orange-500";
        statusLabel = "即将用尽";
      }
      return { customer: c, quota: q, pct, statusColor, statusLabel };
    });
  }, [customers, quotas, getOrCreateQuota]);

  const openEditModal = (customerId: string, currentQuota: number) => {
    setEditingCustomerId(customerId);
    setNewQuotaValue(currentQuota);
    setEditModalOpen(true);
  };

  const handleSaveQuota = () => {
    if (editingCustomerId) {
      setMonthlyQuota(editingCustomerId, newQuotaValue);
    }
    setEditModalOpen(false);
    setEditingCustomerId(null);
  };

  const handleResetAll = () => {
    resetMonthlyQuotas();
    setResetConfirmOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="额度管控"
        subtitle="管理客户每月免费上门服务额度，自动重置周期，超额自费转换"
        actions={
          <button
            onClick={() => setResetConfirmOpen(true)}
            className="btn-secondary"
          >
            <RotateCcw className="w-4 h-4" />
            一键重置本月额度
          </button>
        }
      />

      <div className="grid grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={Gift}
          label="总免费额度"
          value={stats.totalQuota}
          trend="次/月"
          gradient="bg-gradient-to-br from-deep-500 to-blue-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={TrendingUp}
          label="已使用额度"
          value={stats.totalUsed}
          trend={`${Math.round((stats.totalUsed / (stats.totalQuota || 1)) * 100)}%`}
          gradient="bg-gradient-to-br from-aqua-500 to-teal-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={Wallet}
          label="剩余额度"
          value={stats.remaining}
          trend="次可用"
          gradient="bg-gradient-to-br from-emerald-500 to-green-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={History}
          label="重置记录"
          value={stats.resetCount}
          trend="历史累计"
          gradient="bg-gradient-to-br from-violet-500 to-purple-700"
          iconBg="bg-white/20"
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-xl font-bold text-ink-900">客户额度列表</h2>
              <p className="text-sm text-ink-500 mt-1">查看和调整各客户的月度免费额度</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header">客户</th>
                  <th className="table-header">等级</th>
                  <th className="table-header">月额度</th>
                  <th className="table-header">已用</th>
                  <th className="table-header w-64">使用进度</th>
                  <th className="table-header">状态</th>
                  <th className="table-header text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {customerQuotas.map(({ customer, quota, pct, statusColor, statusLabel }) => (
                  <tr key={customer.id} className="hover:bg-aqua-50/30 transition-colors">
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-deep-400 to-aqua-500 flex items-center justify-center text-white text-sm font-semibold">
                          {customer.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-ink-900">{customer.name}</p>
                          <p className="text-xs text-ink-500">{customer.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span
                        className={`chip ${
                          customer.tier === "vip"
                            ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-white"
                            : customer.tier === "premium"
                            ? "bg-gradient-to-r from-violet-500 to-purple-500 text-white"
                            : "bg-ink-100 text-ink-600"
                        }`}
                      >
                        {TIER_LABELS[customer.tier]}
                      </span>
                    </td>
                    <td className="table-cell font-semibold text-ink-900">
                      {quota.monthlyFreeQuota} 次
                    </td>
                    <td className="table-cell">
                      <span className={pct >= 100 ? "text-red-600 font-semibold" : "text-ink-700"}>
                        {quota.usedQuota} 次
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2.5 bg-ink-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full bg-gradient-to-r ${statusColor} rounded-full transition-all`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <span className="text-xs text-ink-500 w-12 text-right">{Math.round(pct)}%</span>
                      </div>
                    </td>
                    <td className="table-cell">
                      {pct >= 100 ? (
                        <span className="chip chip-paid flex items-center gap-1">
                          <XCircle className="w-3 h-3" />
                          {statusLabel}
                        </span>
                      ) : pct >= 70 ? (
                        <span className="chip chip-status-pending flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          {statusLabel}
                        </span>
                      ) : (
                        <span className="chip chip-free flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {statusLabel}
                        </span>
                      )}
                    </td>
                    <td className="table-cell text-right">
                      <button
                        onClick={() => openEditModal(customer.id, quota.monthlyFreeQuota)}
                        className="p-2 rounded-lg hover:bg-aqua-50 text-ink-500 hover:text-deep-600 transition-colors"
                        title="调整额度"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <History className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink-900">额度重置记录</h2>
              <p className="text-xs text-ink-500">自动或手动重置历史</p>
            </div>
          </div>

          <div className="space-y-4 max-h-[500px] overflow-y-auto scrollbar-thin pr-2">
            {resetLogs.length === 0 ? (
              <div className="text-center py-12 text-ink-400">
                <RefreshCw className="w-10 h-10 mx-auto mb-3 opacity-50" />
                <p className="text-sm">暂无重置记录</p>
              </div>
            ) : (
              resetLogs
                .sort((a, b) => new Date(b.resetAt).getTime() - new Date(a.resetAt).getTime())
                .slice(0, 15)
                .map((log, idx) => {
                  const customer = customers.find(
                    (c) => quotas.find((q) => q.id === log.quotaId)?.customerId === c.id
                  );
                  return (
                    <div key={log.id} className="relative pl-8 pb-4">
                      {idx < resetLogs.length - 1 && (
                        <div className="absolute left-[11px] top-6 bottom-0 w-0.5 bg-gradient-to-b from-aqua-300 to-transparent" />
                      )}
                      <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-gradient-to-br from-aqua-400 to-deep-500 flex items-center justify-center shadow-lg shadow-deep-500/30">
                        <RefreshCw className="w-3 h-3 text-white" />
                      </div>
                      <div className="glass-card p-3 ml-2">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-sm font-semibold text-ink-900">
                            {customer?.name || "未知客户"}
                          </p>
                          <span className="chip chip-free">重置</span>
                        </div>
                        <p className="text-xs text-ink-500">
                          已用 {log.previousUsed} 次 → 重置为 {log.resetTo} 次
                        </p>
                        <p className="text-xs text-ink-400 mt-1">{formatDateTime(log.resetAt)}</p>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      </div>

      <Modal
        open={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setEditingCustomerId(null);
        }}
        title="调整月度免费额度"
      >
        {editingCustomerId && (
          <div className="space-y-5">
            <div>
              <p className="text-sm text-ink-500 mb-2">
                当前客户：
                <span className="font-semibold text-ink-900">
                  {customers.find((c) => c.id === editingCustomerId)?.name}
                </span>
              </p>
            </div>
            <div>
              <label className="label-text">每月免费上门次数</label>
              <input
                type="number"
                min={0}
                max={99}
                value={newQuotaValue}
                onChange={(e) => setNewQuotaValue(Math.max(0, parseInt(e.target.value) || 0))}
                className="input-field"
              />
              <p className="text-xs text-ink-500 mt-1.5">
                设置该客户每月可享受的免费上门维护次数
              </p>
            </div>
            <div className="flex gap-3 pt-4">
              <button
                onClick={() => {
                  setEditModalOpen(false);
                  setEditingCustomerId(null);
                }}
                className="btn-secondary flex-1"
              >
                取消
              </button>
              <button onClick={handleSaveQuota} className="btn-primary flex-1">
                保存修改
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="确认重置所有额度"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-4 p-4 rounded-xl bg-amber-50 border border-amber-200">
            <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-900">此操作将重置所有客户的本月额度</p>
              <p className="text-sm text-amber-700 mt-1">
                已用额度将清零，免费额度恢复为各客户配置的月度值。此操作不可撤销。
              </p>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setResetConfirmOpen(false)} className="btn-secondary flex-1">
              取消
            </button>
            <button onClick={handleResetAll} className="btn-danger flex-1">
              <RotateCcw className="w-4 h-4" />
              确认重置
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
