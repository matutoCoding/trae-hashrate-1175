import { useState, useMemo, useEffect } from "react";
import { ChevronLeft, ChevronRight, Plus, Calendar, Clock, Droplets, User, AlertCircle, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/UI/PageHeader";
import { Modal } from "@/components/UI/Modal";
import { useOrderStore } from "@/store/orderStore";
import { useCustomerStore } from "@/store/customerStore";
import { useMaintainerStore } from "@/store/maintainerStore";
import { useQuotaStore } from "@/store/quotaStore";
import { getWeekDates, WEEKDAY_LABELS, isSameDay, formatTime, formatCurrency, formatDateTime, addMinutes, generateTimeSlots } from "@/utils";
import { SERVICE_TYPE_LABELS, SERVICE_TYPE_FEES, STATUS_LABELS, AQUARIUM_TYPE_LABELS, type ServiceType, type Order } from "@/types";

const DURATION_OPTIONS = [30, 60, 90, 120];

const formatDateInput = (date: Date): string => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

interface FormData {
  customerId: string;
  aquariumId: string;
  maintainerId: string;
  serviceType: ServiceType;
  date: string;
  startTime: string;
  durationMinutes: number;
  note: string;
}

const defaultFormData: FormData = {
  customerId: "",
  aquariumId: "",
  maintainerId: "",
  serviceType: "routine",
  date: formatDateInput(new Date()),
  startTime: "09:00",
  durationMinutes: 60,
  note: "",
};

export const Schedule = () => {
  const orders = useOrderStore((s) => s.orders);
  const loadOrders = useOrderStore((s) => s.loadOrders);
  const createOrder = useOrderStore((s) => s.createOrder);
  const cancelOrder = useOrderStore((s) => s.cancelOrder);
  const checkConflicts = useOrderStore((s) => s.checkConflicts);

  const customers = useCustomerStore((s) => s.customers);
  const loadCustomers = useCustomerStore((s) => s.loadCustomers);

  const maintainers = useMaintainerStore((s) => s.maintainers);
  const loadMaintainers = useMaintainerStore((s) => s.loadMaintainers);

  const quotas = useQuotaStore((s) => s.quotas);
  const loadQuotas = useQuotaStore((s) => s.loadQuotas);

  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const start = new Date();
    const day = start.getDay();
    const diff = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - diff);
    start.setHours(0, 0, 0, 0);
    return start;
  });

  const [selectedMaintainerId, setSelectedMaintainerId] = useState<string>("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);

  useEffect(() => {
    loadCustomers();
    loadMaintainers();
    loadQuotas();
    loadOrders();
  }, [loadCustomers, loadMaintainers, loadQuotas, loadOrders]);

  const weekDates = useMemo(() => getWeekDates(currentWeekStart), [currentWeekStart]);

  const filteredMaintainers = useMemo(() => {
    if (selectedMaintainerId === "all") {
      return maintainers.filter((m) => m.active);
    }
    return maintainers.filter((m) => m.active && m.id === selectedMaintainerId);
  }, [maintainers, selectedMaintainerId]);

  const weekStartStr = formatDateInput(weekDates[0]);
  const weekEndStr = formatDateInput(weekDates[6]);

  const weekOrders = useMemo(() => {
    return orders.filter((order) => {
      const orderDate = new Date(order.startTime);
      return (
        orderDate >= new Date(weekDates[0]) &&
        orderDate <= new Date(weekDates[6]) &&
        (selectedMaintainerId === "all" || order.maintainerId === selectedMaintainerId)
      );
    });
  }, [orders, weekDates, selectedMaintainerId]);

  const selectedCustomer = useMemo(() => customers.find((c) => c.id === formData.customerId), [customers, formData.customerId]);

  const customerQuota = useMemo(() => {
    if (!formData.customerId) {
      return null;
    }
    return quotas.find((q) => q.customerId === formData.customerId);
  }, [quotas, formData.customerId]);

  const remainingQuota = useMemo(() => {
    if (!customerQuota) return null;
    return customerQuota.monthlyFreeQuota - customerQuota.usedQuota;
  }, [customerQuota]);

  const conflicts = useMemo(() => {
    if (!formData.maintainerId || !formData.date || !formData.startTime) {
      return [];
    }
    const start = new Date(`${formData.date}T${formData.startTime}:00`).toISOString();
    const end = addMinutes(start, formData.durationMinutes);
    return checkConflicts(formData.maintainerId, start, end);
  }, [checkConflicts, formData.maintainerId, formData.date, formData.startTime, formData.durationMinutes]);

  const handlePrevWeek = () => {
    const prev = new Date(currentWeekStart);
    prev.setDate(prev.getDate() - 7);
    setCurrentWeekStart(prev);
  };

  const handleNextWeek = () => {
    const next = new Date(currentWeekStart);
    next.setDate(next.getDate() + 7);
    setCurrentWeekStart(next);
  };

  const handleThisWeek = () => {
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1;
    now.setDate(now.getDate() - diff);
    now.setHours(0, 0, 0, 0);
    setCurrentWeekStart(now);
  };

  const openCreateModal = () => {
    setFormData(defaultFormData);
    setIsCreateModalOpen(true);
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setFormData(defaultFormData);
  };

  const openDetailModal = (order: Order) => {
    setSelectedOrder(order);
    setIsDetailModalOpen(true);
  };

  const closeDetailModal = () => {
    setIsDetailModalOpen(false);
    setSelectedOrder(null);
  };

  const handleCancelOrder = () => {
    if (selectedOrder) {
      cancelOrder(selectedOrder.id);
      closeDetailModal();
    }
  };

  const handleFormChange = (field: keyof FormData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleCustomerChange = (customerId: string) => {
    setFormData((prev) => ({ ...prev, customerId, aquariumId: "" }));
  };

  const handleSubmit = () => {
    if (!formData.customerId || !formData.aquariumId || !formData.maintainerId || !formData.serviceType || !formData.date || !formData.startTime) {
      return;
    }
    if (conflicts.length > 0) {
      return;
    }

    const start = new Date(`${formData.date}T${formData.startTime}:00`).toISOString();
    const result = createOrder({
      customerId: formData.customerId,
      aquariumId: formData.aquariumId,
      maintainerId: formData.maintainerId,
      serviceType: formData.serviceType,
      startTime: start,
      durationMinutes: formData.durationMinutes,
      note: formData.note || undefined,
    });

    if (result.success) {
      closeCreateModal();
    }
  };

  const getOrdersForCell = (maintainerId: string, date: Date) => {
    return weekOrders.filter((order) => order.maintainerId === maintainerId && isSameDay(new Date(order.startTime), date));
  };

  const getEventBlockStyle = (order: Order) => {
    const start = new Date(order.startTime);
    const end = new Date(order.endTime);
    const startMinutes = start.getHours() * 60 + start.getMinutes();
    const endMinutes = end.getHours() * 60 + end.getMinutes();
    const duration = endMinutes - startMinutes;
    const top = ((startMinutes - 8 * 60) * 100) / (10 * 60);
    const height = (duration * 100) / (10 * 60);

    let gradientClass;
    if (order.status === "cancelled") {
      gradientClass = "bg-gradient-to-br from-gray-400 to-gray-500";
    } else if (order.isFree) {
      gradientClass = "bg-gradient-to-br from-teal-400 to-cyan-500";
    } else {
      gradientClass = "bg-gradient-to-br from-orange-400 to-rose-500";
    }

    return {
      style: {
        top: `${Math.max(0, top)}%`,
        height: `${Math.min(100 - Math.max(0, top), height)}%`,
      },
      gradientClass,
    };
  };

  const orderDetailCustomer = selectedOrder ? customers.find((c) => c.id === selectedOrder.customerId) : null;
  const orderDetailAquarium = selectedOrder && orderDetailCustomer
    ? orderDetailCustomer.aquariums.find((a) => a.id === selectedOrder.aquariumId)
    : null;
  const orderDetailMaintainer = selectedOrder ? maintainers.find((m) => m.id === selectedOrder.maintainerId) : null;

  const isFormValid = formData.customerId && formData.aquariumId && formData.maintainerId && formData.serviceType && formData.date && formData.startTime && conflicts.length === 0;

  return (
    <div>
      <PageHeader
        title="维护排期"
        subtitle="查看和管理维护师的日程安排"
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrevWeek}
                className="w-9 h-9 rounded-full bg-white border border-ink-200 flex items-center justify-center text-ink-600 hover:bg-aqua-50 hover:border-aqua-300 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={handleThisWeek}
                className="px-4 py-2 rounded-full bg-white border border-ink-200 text-ink-700 hover:bg-aqua-50 hover:border-aqua-300 transition-colors text-sm font-medium"
              >
                本周
              </button>
              <button
                onClick={handleNextWeek}
                className="w-9 h-9 rounded-full bg-white border border-ink-200 flex items-center justify-center text-ink-600 hover:bg-aqua-50 hover:border-aqua-300 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <select
              value={selectedMaintainerId}
              onChange={(e) => setSelectedMaintainerId(e.target.value)}
              className="input-field w-auto min-w-[160px]"
            >
              <option value="all">全部维护师</option>
              {maintainers.filter((m) => m.active).map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>

            <button onClick={openCreateModal} className="btn-primary">
              <Plus className="w-4 h-4" />
              新建派单
            </button>
          </div>
        }
      />

      <div className="glass-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink-900">
            {weekStartStr} ~ {weekEndStr}
          </h2>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-gradient-to-br from-teal-400 to-cyan-500" />
              <span className="text-ink-600">免费服务</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-gradient-to-br from-orange-400 to-rose-500" />
              <span className="text-ink-600">自费服务</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-gradient-to-br from-gray-400 to-gray-500" />
              <span className="text-ink-600">已取消</span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="grid" style={{ gridTemplateColumns: `140px repeat(7, 1fr)` }}>
              <div className="p-3 text-center font-semibold text-ink-500 text-sm border-b border-ink-100" />
              {weekDates.map((date, idx) => {
                const isToday = isSameDay(date, new Date());
                return (
                  <div
                    key={idx}
                    className={`p-3 text-center border-b border-ink-100 ${isToday ? "bg-aqua-50/50" : ""}`}
                  >
                    <p className="text-sm font-semibold text-ink-700">{WEEKDAY_LABELS[idx]}</p>
                    <p className={`text-lg font-bold font-display ${isToday ? "text-deep-600" : "text-ink-900"}`}>
                      {date.getMonth() + 1}/{date.getDate()}
                    </p>
                  </div>
                );
              })}
            </div>

            {filteredMaintainers.map((maintainer) => (
              <div key={maintainer.id} className="grid" style={{ gridTemplateColumns: `140px repeat(7, 1fr)` }}>
                <div className="p-3 border-b border-r border-ink-100 bg-white/50">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-deep-400 to-aqua-500 flex items-center justify-center text-white text-sm font-semibold">
                      {maintainer.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink-900">{maintainer.name}</p>
                      <p className="text-xs text-ink-500">{maintainer.workStartTime}-{maintainer.workEndTime}</p>
                    </div>
                  </div>
                </div>

                {weekDates.map((date, dayIdx) => {
                  const cellOrders = getOrdersForCell(maintainer.id, date);
                  const isToday = isSameDay(date, new Date());
                  return (
                    <div
                      key={dayIdx}
                      className={`relative border-b border-r border-ink-100 h-32 ${isToday ? "bg-aqua-50/30" : ""}`}
                    >
                      {cellOrders.map((order) => {
                        const { style, gradientClass } = getEventBlockStyle(order);
                        const customer = customers.find((c) => c.id === order.customerId);
                        return (
                          <div
                            key={order.id}
                            onClick={() => openDetailModal(order)}
                            className={`absolute left-1 right-1 rounded-lg px-2 py-1 text-white text-xs cursor-pointer hover:scale-[1.02] hover:shadow-lg transition-all overflow-hidden ${gradientClass} ${order.status === "cancelled" ? "opacity-60" : ""}`}
                            style={style}
                          >
                            <p className="font-semibold truncate">{customer?.name || "未知"}</p>
                            <p className="text-white/80 text-[10px]">
                              {formatTime(order.startTime)}-{formatTime(order.endTime)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ))}

            {filteredMaintainers.length === 0 && (
              <div className="col-span-8 text-center py-12 text-ink-400">
                <Droplets className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>暂无维护师数据</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal open={isCreateModalOpen} onClose={closeCreateModal} title="新建派单" maxWidth="max-w-2xl">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">
                <User className="w-4 h-4 inline mr-1" />客户
              </label>
              <select
                value={formData.customerId}
                onChange={(e) => handleCustomerChange(e.target.value)}
                className="input-field"
              >
                <option value="">请选择客户</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">
                <Droplets className="w-4 h-4 inline mr-1" />鱼缸
              </label>
              <select
                value={formData.aquariumId}
                onChange={(e) => handleFormChange("aquariumId", e.target.value)}
                className="input-field"
                disabled={!formData.customerId}
              >
                <option value="">请选择鱼缸</option>
                {selectedCustomer?.aquariums.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({AQUARIUM_TYPE_LABELS[a.type]} {a.capacity}L)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">
                <User className="w-4 h-4 inline mr-1" />维护师
              </label>
              <select
                value={formData.maintainerId}
                onChange={(e) => handleFormChange("maintainerId", e.target.value)}
                className="input-field"
              >
                <option value="">请选择维护师</option>
                {maintainers.filter((m) => m.active).map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">
                <Droplets className="w-4 h-4 inline mr-1" />服务类型
              </label>
              <select
                value={formData.serviceType}
                onChange={(e) => handleFormChange("serviceType", e.target.value)}
                className="input-field"
              >
                {(Object.keys(SERVICE_TYPE_LABELS) as ServiceType[]).map((type) => (
                  <option key={type} value={type}>
                    {SERVICE_TYPE_LABELS[type]} ({formatCurrency(SERVICE_TYPE_FEES[type])})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">
                <Calendar className="w-4 h-4 inline mr-1" />日期
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => handleFormChange("date", e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">
                <Clock className="w-4 h-4 inline mr-1" />开始时间
              </label>
              <select
                value={formData.startTime}
                onChange={(e) => handleFormChange("startTime", e.target.value)}
                className="input-field"
              >
                {generateTimeSlots(8, 18, 30).map((slot) => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">服务时长</label>
              <select
                value={formData.durationMinutes}
                onChange={(e) => handleFormChange("durationMinutes", Number(e.target.value))}
                className="input-field"
              >
                {DURATION_OPTIONS.map((d) => (
                  <option key={d} value={d}>{d} 分钟</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">费用</label>
              <div className="input-field bg-ink-50">
                {customerQuota && remainingQuota !== null && remainingQuota > 0 ? (
                  <span className="text-aqua-600 font-medium">免费 (剩余 {remainingQuota}/{customerQuota.monthlyFreeQuota} 次)</span>
                ) : (
                  <span className="text-coral-600 font-medium">{formatCurrency(SERVICE_TYPE_FEES[formData.serviceType])}</span>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="label-text">备注</label>
            <textarea
              value={formData.note}
              onChange={(e) => handleFormChange("note", e.target.value)}
              placeholder="选填，填写特殊需求..."
              className="input-field min-h-[80px] resize-none"
            />
          </div>

          {conflicts.length > 0 && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-red-700 mb-1">时段冲突</p>
                  {conflicts.map((c) => {
                    const m = maintainers.find((m) => m.id === c.maintainerId);
                    return (
                      <p key={c.id} className="text-sm text-red-600">
                        {m?.name} {formatDateTime(c.startTime)} - {formatTime(c.endTime)} {SERVICE_TYPE_LABELS[c.serviceType]}
                      </p>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button onClick={closeCreateModal} className="btn-secondary">取消</button>
            <button
              onClick={handleSubmit}
              disabled={!isFormValid}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              <Plus className="w-4 h-4" />
              确认派单
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={isDetailModalOpen} onClose={closeDetailModal} title="派单详情">
        {selectedOrder && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className={`chip ${selectedOrder.status === "cancelled" ? "chip-status-cancelled" : selectedOrder.isFree ? "chip-free" : "chip-paid"}`}>
                {selectedOrder.status === "cancelled" ? STATUS_LABELS[selectedOrder.status] : selectedOrder.isFree ? "免费" : `自费 ${formatCurrency(selectedOrder.fee)}`}
              </div>
              <span className={`chip chip-status-${selectedOrder.status === "in_progress" ? "progress" : selectedOrder.status}`}>
                {STATUS_LABELS[selectedOrder.status]}
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-ink-50">
                <User className="w-5 h-5 text-deep-500" />
                <div>
                  <p className="text-xs text-ink-500">客户</p>
                  <p className="font-semibold text-ink-900">{orderDetailCustomer?.name || "未知"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-ink-50">
                <Droplets className="w-5 h-5 text-aqua-500" />
                <div>
                  <p className="text-xs text-ink-500">鱼缸</p>
                  <p className="font-semibold text-ink-900">
                    {orderDetailAquarium?.name || "未知"}
                    {orderDetailAquarium && (
                      <span className="text-ink-500 font-normal ml-2">
                        ({AQUARIUM_TYPE_LABELS[orderDetailAquarium.type]} {orderDetailAquarium.capacity}L)
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-ink-50">
                <User className="w-5 h-5 text-violet-500" />
                <div>
                  <p className="text-xs text-ink-500">维护师</p>
                  <p className="font-semibold text-ink-900">{orderDetailMaintainer?.name || "未知"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-ink-50">
                <Droplets className="w-5 h-5 text-teal-500" />
                <div>
                  <p className="text-xs text-ink-500">服务类型</p>
                  <p className="font-semibold text-ink-900">{SERVICE_TYPE_LABELS[selectedOrder.serviceType]}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-ink-50">
                <Calendar className="w-5 h-5 text-coral-500" />
                <div>
                  <p className="text-xs text-ink-500">时间</p>
                  <p className="font-semibold text-ink-900">
                    {formatDateTime(selectedOrder.startTime)} - {formatTime(selectedOrder.endTime)}
                  </p>
                </div>
              </div>

              {selectedOrder.note && (
                <div className="p-3 rounded-xl bg-ink-50">
                  <p className="text-xs text-ink-500 mb-1">备注</p>
                  <p className="text-ink-700">{selectedOrder.note}</p>
                </div>
              )}
            </div>

            {selectedOrder.status !== "cancelled" && selectedOrder.status !== "completed" && (
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={closeDetailModal} className="btn-secondary">关闭</button>
                <button onClick={handleCancelOrder} className="btn-danger">
                  <Trash2 className="w-4 h-4" />
                  取消派单
                </button>
              </div>
            )}

            {(selectedOrder.status === "cancelled" || selectedOrder.status === "completed") && (
              <div className="flex justify-end pt-2">
                <button onClick={closeDetailModal} className="btn-secondary">关闭</button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
