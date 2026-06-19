import { useState, useMemo, useEffect } from "react";
import { Receipt, TrendingUp, Gift, CreditCard, Droplets, Plus, ChevronDown, ChevronUp, Search, Filter } from "lucide-react";
import { PageHeader } from "@/components/UI/PageHeader";
import { StatCard } from "@/components/UI/StatCard";
import { Modal } from "@/components/UI/Modal";
import { useConsumptionStore } from "@/store/consumptionStore";
import { useCustomerStore } from "@/store/customerStore";
import { useOrderStore } from "@/store/orderStore";
import { formatDateTime, formatCurrency } from "@/utils";
import { SERVICE_TYPE_LABELS, STATUS_LABELS } from "@/types";
import type { Consumption as ConsumptionModel, WaterTest } from "@/types";

const CONSUMPTION_TYPE_LABELS: Record<string, string> = {
  free_service: "免费",
  paid_service: "自费",
  material: "物料",
};

const CONSUMPTION_TYPE_COLORS: Record<string, string> = {
  free_service: "chip-free",
  paid_service: "chip-paid",
  material: "bg-violet-100 text-violet-700",
};

const WATER_PARAM_RANGES = {
  ph: { min: 6.5, max: 7.5, unit: "", label: "pH值" },
  temperature: { min: 24, max: 28, unit: "°C", label: "温度" },
  ammonia: { min: 0, max: 0.02, unit: "", label: "氨氮" },
  nitrite: { min: 0, max: 0.02, unit: "", label: "亚硝酸盐" },
  nitrate: { min: 0, max: 40, unit: "", label: "硝酸盐" },
};

const isNormal = (key: keyof typeof WATER_PARAM_RANGES, value: number): boolean => {
  const range = WATER_PARAM_RANGES[key];
  if (key === "ammonia" || key === "nitrite") {
    return value < range.max;
  }
  return value >= range.min && value <= range.max;
};

const Gauge = ({
  label,
  value,
  unit,
  min,
  max,
  normal,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  normal: boolean;
}) => {
  const displayMin = min;
  const displayMax = max * 1.5;
  const percentage = Math.min(100, Math.max(0, ((value - displayMin) / (displayMax - displayMin)) * 100));
  const normalStart = ((min - displayMin) / (displayMax - displayMin)) * 100;
  const normalEnd = ((max - displayMin) / (displayMax - displayMin)) * 100;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-28 h-14 overflow-hidden">
        <div className="absolute w-28 h-28 rounded-full border-8 border-ink-100" style={{ clipPath: "polygon(0 0, 100% 0, 100% 50%, 0 50%)" }} />
        <div
          className="absolute w-28 h-28 rounded-full border-8"
          style={{
            borderColor: normal ? "#10b981" : "#f43f5e",
            clipPath: "polygon(0 0, 100% 0, 100% 50%, 0 50%)",
            transform: `rotate(${percentage * 1.8 - 90}deg)`,
            transformOrigin: "50% 100%",
          }}
        />
        <div
          className="absolute w-28 h-28 rounded-full"
          style={{
            background: `conic-gradient(from ${normalStart * 1.8 - 90}deg, #10b981 ${(normalEnd - normalStart) * 1.8}deg, transparent 0deg)`,
            opacity: 0.15,
            clipPath: "polygon(0 0, 100% 0, 100% 50%, 0 50%)",
          }}
        />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2">
          <span className={`font-bold text-xl font-display ${normal ? "text-emerald-600" : "text-red-500"}`}>
            {value}
          </span>
          <span className="text-xs text-ink-500 ml-0.5">{unit}</span>
        </div>
      </div>
      <p className="text-xs text-ink-600 mt-1 font-medium">{label}</p>
      <p className="text-xs text-ink-400">
        {min}
        {unit}~{max}
        {unit}
      </p>
    </div>
  );
};

export const Consumption = () => {
  const loadConsumptions = useConsumptionStore((s) => s.loadConsumptions);
  const consumptions = useConsumptionStore((s) => s.consumptions);
  const waterTests = useConsumptionStore((s) => s.waterTests);
  const getTotalRevenue = useConsumptionStore((s) => s.getTotalRevenue);
  const getTotalFreeServices = useConsumptionStore((s) => s.getTotalFreeServices);
  const addWaterTest = useConsumptionStore((s) => s.addWaterTest);
  const getWaterTestByOrder = useConsumptionStore((s) => s.getWaterTestByOrder);
  const customers = useCustomerStore((s) => s.customers);
  const loadCustomers = useCustomerStore((s) => s.loadCustomers);
  const orders = useOrderStore((s) => s.orders);
  const loadOrders = useOrderStore((s) => s.loadOrders);

  const [customerFilter, setCustomerFilter] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedConsumption, setSelectedConsumption] = useState<ConsumptionModel | null>(null);
  const [waterForm, setWaterForm] = useState<Omit<WaterTest, "id" | "orderId" | "testedAt">>({
    ph: 7.0,
    temperature: 26,
    ammonia: 0.01,
    nitrite: 0.01,
    nitrate: 20,
    note: "",
  });

  useEffect(() => {
    loadConsumptions();
    loadCustomers();
    loadOrders();
  }, [loadConsumptions, loadCustomers, loadOrders]);

  const stats = useMemo(() => {
    const totalRevenue = getTotalRevenue();
    const freeCount = getTotalFreeServices();
    const paidCount = consumptions.filter((c) => c.type === "paid_service").length;
    const waterTestCount = waterTests.length;
    return { totalRevenue, freeCount, paidCount, waterTestCount };
  }, [consumptions, waterTests, getTotalRevenue, getTotalFreeServices]);

  const filteredConsumptions = useMemo(() => {
    return consumptions
      .filter((c) => (customerFilter ? c.customerId === customerFilter : true))
      .filter((c) => (typeFilter ? c.type === typeFilter : true))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [consumptions, customerFilter, typeFilter]);

  const filteredTotal = useMemo(() => {
    return filteredConsumptions.reduce((sum, c) => sum + c.amount, 0);
  }, [filteredConsumptions]);

  const toggleRow = (id: string) => {
    const next = new Set(expandedRows);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setExpandedRows(next);
  };

  const openWaterTestModal = (consumption: ConsumptionModel) => {
    setSelectedConsumption(consumption);
    setWaterForm({
      ph: 7.0,
      temperature: 26,
      ammonia: 0.01,
      nitrite: 0.01,
      nitrate: 20,
      note: "",
    });
    setModalOpen(true);
  };

  const handleSubmitWaterTest = () => {
    if (!selectedConsumption) return;
    addWaterTest({
      orderId: selectedConsumption.orderId,
      ...waterForm,
    });
    setModalOpen(false);
    setSelectedConsumption(null);
  };

  const getCustomerName = (customerId: string) => {
    return customers.find((c) => c.id === customerId)?.name || "未知客户";
  };

  const canAddWaterTest = (consumption: ConsumptionModel) => {
    const order = orders.find((o) => o.id === consumption.orderId);
    if (!order || order.status !== "completed") return false;
    return !getWaterTestByOrder(consumption.orderId);
  };

  return (
    <div>
      <PageHeader
        title="消费明细"
        subtitle="查看所有消费记录与水质检测报告"
      />

      <div className="grid grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={TrendingUp}
          label="累计营收"
          value={formatCurrency(stats.totalRevenue)}
          trend="全部记录"
          gradient="bg-gradient-to-br from-violet-500 to-purple-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={Gift}
          label="免费服务次数"
          value={stats.freeCount}
          trend="使用免费额度"
          gradient="bg-gradient-to-br from-aqua-500 to-teal-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={CreditCard}
          label="自费服务次数"
          value={stats.paidCount}
          trend="付费服务"
          gradient="bg-gradient-to-br from-coral-500 to-orange-600"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={Droplets}
          label="水质检测次数"
          value={stats.waterTestCount}
          trend="检测记录"
          gradient="bg-gradient-to-br from-deep-500 to-blue-700"
          iconBg="bg-white/20"
        />
      </div>

      <div className="glass-card p-6 mb-6">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-ink-400" />
            <span className="text-sm font-medium text-ink-700">筛选：</span>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={customerFilter}
              onChange={(e) => setCustomerFilter(e.target.value)}
              className="input-field w-48"
            >
              <option value="">全部客户</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="input-field w-40"
            >
              <option value="">全部类型</option>
              <option value="free_service">免费</option>
              <option value="paid_service">自费</option>
              <option value="material">物料</option>
            </select>
            {(customerFilter || typeFilter) && (
              <button
                onClick={() => {
                  setCustomerFilter("");
                  setTypeFilter("");
                }}
                className="text-sm text-ink-500 hover:text-ink-700"
              >
                清除筛选
              </button>
            )}
          </div>
          <div className="flex-1" />
          <div className="flex items-center gap-2 text-sm text-ink-500">
            <Search className="w-4 h-4" />
            共 {filteredConsumptions.length} 条记录
          </div>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr>
              <th className="table-header w-10"></th>
              <th className="table-header">日期</th>
              <th className="table-header">客户</th>
              <th className="table-header">订单号</th>
              <th className="table-header">类型</th>
              <th className="table-header">金额</th>
              <th className="table-header">描述</th>
              <th className="table-header">操作</th>
            </tr>
          </thead>
          <tbody>
            {filteredConsumptions.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-ink-400">
                  <Receipt className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>暂无消费记录</p>
                </td>
              </tr>
            ) : (
              filteredConsumptions.map((consumption) => {
                const waterTest = getWaterTestByOrder(consumption.orderId);
                const isExpanded = expandedRows.has(consumption.id);
                return (
                  <>
                    <tr
                      key={consumption.id}
                      className="border-t border-ink-100 hover:bg-aqua-50/30 transition-colors"
                    >
                      <td className="table-cell">
                        {waterTest && (
                          <button
                            onClick={() => toggleRow(consumption.id)}
                            className="w-6 h-6 rounded-lg hover:bg-ink-100 flex items-center justify-center text-ink-500"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        )}
                      </td>
                      <td className="table-cell">{formatDateTime(consumption.createdAt)}</td>
                      <td className="table-cell font-medium text-ink-900">
                        {getCustomerName(consumption.customerId)}
                      </td>
                      <td className="table-cell font-mono text-xs text-ink-500">
                        #{consumption.orderId}
                      </td>
                      <td className="table-cell">
                        <span className={`chip ${CONSUMPTION_TYPE_COLORS[consumption.type]}`}>
                          {CONSUMPTION_TYPE_LABELS[consumption.type]}
                        </span>
                      </td>
                      <td className="table-cell font-semibold">
                        {consumption.amount > 0 ? (
                          <span className="text-coral-600">{formatCurrency(consumption.amount)}</span>
                        ) : (
                          <span className="text-ink-400">-</span>
                        )}
                      </td>
                      <td className="table-cell text-ink-600 max-w-xs truncate">
                        {consumption.description}
                      </td>
                      <td className="table-cell">
                        {canAddWaterTest(consumption) && (
                          <button
                            onClick={() => openWaterTestModal(consumption)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-gradient-to-r from-deep-500 to-aqua-500 text-white hover:shadow-lg hover:shadow-deep-500/25 transition-all"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            录入水质检测
                          </button>
                        )}
                      </td>
                    </tr>
                    {isExpanded && waterTest && (
                      <tr className="bg-gradient-to-r from-aqua-50/50 to-teal-50/30">
                        <td colSpan={8} className="px-4 py-6">
                          <div className="flex items-center gap-2 mb-4">
                            <Droplets className="w-5 h-5 text-aqua-600" />
                            <span className="font-semibold text-ink-800">水质检测报告</span>
                            <span className="text-xs text-ink-400 ml-2">
                              检测时间：{formatDateTime(waterTest.testedAt)}
                            </span>
                          </div>
                          <div className="flex items-start justify-around flex-wrap gap-4">
                            <Gauge
                              label={WATER_PARAM_RANGES.ph.label}
                              value={waterTest.ph}
                              unit={WATER_PARAM_RANGES.ph.unit}
                              min={WATER_PARAM_RANGES.ph.min}
                              max={WATER_PARAM_RANGES.ph.max}
                              normal={isNormal("ph", waterTest.ph)}
                            />
                            <Gauge
                              label={WATER_PARAM_RANGES.temperature.label}
                              value={waterTest.temperature}
                              unit={WATER_PARAM_RANGES.temperature.unit}
                              min={WATER_PARAM_RANGES.temperature.min}
                              max={WATER_PARAM_RANGES.temperature.max}
                              normal={isNormal("temperature", waterTest.temperature)}
                            />
                            <Gauge
                              label={WATER_PARAM_RANGES.ammonia.label}
                              value={waterTest.ammonia}
                              unit={WATER_PARAM_RANGES.ammonia.unit}
                              min={WATER_PARAM_RANGES.ammonia.min}
                              max={WATER_PARAM_RANGES.ammonia.max}
                              normal={isNormal("ammonia", waterTest.ammonia)}
                            />
                            <Gauge
                              label={WATER_PARAM_RANGES.nitrite.label}
                              value={waterTest.nitrite}
                              unit={WATER_PARAM_RANGES.nitrite.unit}
                              min={WATER_PARAM_RANGES.nitrite.min}
                              max={WATER_PARAM_RANGES.nitrite.max}
                              normal={isNormal("nitrite", waterTest.nitrite)}
                            />
                            <Gauge
                              label={WATER_PARAM_RANGES.nitrate.label}
                              value={waterTest.nitrate}
                              unit={WATER_PARAM_RANGES.nitrate.unit}
                              min={WATER_PARAM_RANGES.nitrate.min}
                              max={WATER_PARAM_RANGES.nitrate.max}
                              normal={isNormal("nitrate", waterTest.nitrate)}
                            />
                          </div>
                          {waterTest.note && (
                            <div className="mt-4 p-3 rounded-xl bg-white/60 border border-aqua-100">
                              <p className="text-xs text-ink-500 mb-1">备注</p>
                              <p className="text-sm text-ink-700">{waterTest.note}</p>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </>
                );
              })
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-end gap-4 px-6 py-4 border-t border-ink-100 bg-gradient-to-r from-violet-50/30 to-aqua-50/30">
          <span className="text-sm text-ink-600">筛选后总金额：</span>
          <span className="text-2xl font-bold font-display text-violet-600">
            {formatCurrency(filteredTotal)}
          </span>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="录入水质检测"
        maxWidth="max-w-2xl"
      >
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">
                pH值 <span className="text-ink-400 font-normal">（正常范围 6.5-7.5）</span>
              </label>
              <input
                type="number"
                step="0.1"
                value={waterForm.ph}
                onChange={(e) => setWaterForm({ ...waterForm, ph: parseFloat(e.target.value) || 0 })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">
                温度 <span className="text-ink-400 font-normal">（正常范围 24-28°C）</span>
              </label>
              <input
                type="number"
                step="0.1"
                value={waterForm.temperature}
                onChange={(e) => setWaterForm({ ...waterForm, temperature: parseFloat(e.target.value) || 0 })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">
                氨氮 <span className="text-ink-400 font-normal">（正常 {'<'} 0.02）</span>
              </label>
              <input
                type="number"
                step="0.01"
                value={waterForm.ammonia}
                onChange={(e) => setWaterForm({ ...waterForm, ammonia: parseFloat(e.target.value) || 0 })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">
                亚硝酸盐 <span className="text-ink-400 font-normal">（正常 {'<'} 0.02）</span>
              </label>
              <input
                type="number"
                step="0.01"
                value={waterForm.nitrite}
                onChange={(e) => setWaterForm({ ...waterForm, nitrite: parseFloat(e.target.value) || 0 })}
                className="input-field"
              />
            </div>
            <div className="col-span-2">
              <label className="label-text">
                硝酸盐 <span className="text-ink-400 font-normal">（正常 {'<'} 40）</span>
              </label>
              <input
                type="number"
                step="1"
                value={waterForm.nitrate}
                onChange={(e) => setWaterForm({ ...waterForm, nitrate: parseFloat(e.target.value) || 0 })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-text">备注</label>
            <textarea
              value={waterForm.note}
              onChange={(e) => setWaterForm({ ...waterForm, note: e.target.value })}
              rows={3}
              placeholder="可选：记录水质状况说明或建议..."
              className="input-field resize-none"
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              取消
            </button>
            <button
              onClick={handleSubmitWaterTest}
              className="btn-primary"
            >
              <Plus className="w-4 h-4" />
              确认录入
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
