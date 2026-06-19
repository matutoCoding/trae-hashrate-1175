import { useState, useMemo, useEffect } from "react";
import { UserCog, Plus, Edit3, Trash2, Phone, Clock, Award, UserCheck, UserX, Users } from "lucide-react";
import { PageHeader } from "@/components/UI/PageHeader";
import { StatCard } from "@/components/UI/StatCard";
import { Modal } from "@/components/UI/Modal";
import { useMaintainerStore } from "@/store/maintainerStore";
import { useOrderStore } from "@/store/orderStore";
import { formatTime, getStartOfWeek, getEndOfWeek, isSameDay } from "@/utils";
import type { Maintainer } from "@/types";

const SKILL_PRESETS = [
  "淡水缸",
  "海水缸",
  "水草缸",
  "珊瑚礁",
  "设备维修",
  "水质检测",
  "疾病治疗",
  "大型鱼缸",
];

interface FormData {
  name: string;
  phone: string;
  skills: string[];
  workStartTime: string;
  workEndTime: string;
}

const defaultFormData: FormData = {
  name: "",
  phone: "",
  skills: [],
  workStartTime: "09:00",
  workEndTime: "18:00",
};

const generateTimeSlots = () => {
  const slots: string[] = [];
  for (let h = 6; h <= 22; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`);
    slots.push(`${String(h).padStart(2, "0")}:30`);
  }
  return slots;
};

export const Maintainers = () => {
  const maintainers = useMaintainerStore((s) => s.maintainers);
  const loadMaintainers = useMaintainerStore((s) => s.loadMaintainers);
  const addMaintainer = useMaintainerStore((s) => s.addMaintainer);
  const updateMaintainer = useMaintainerStore((s) => s.updateMaintainer);
  const deleteMaintainer = useMaintainerStore((s) => s.deleteMaintainer);
  const toggleActive = useMaintainerStore((s) => s.toggleActive);

  const orders = useOrderStore((s) => s.orders);
  const loadOrders = useOrderStore((s) => s.loadOrders);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [editingMaintainer, setEditingMaintainer] = useState<Maintainer | null>(null);
  const [deletingMaintainer, setDeletingMaintainer] = useState<Maintainer | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [customSkill, setCustomSkill] = useState("");

  useEffect(() => {
    loadMaintainers();
    loadOrders();
  }, [loadMaintainers, loadOrders]);

  const stats = useMemo(() => {
    const total = maintainers.length;
    const active = maintainers.filter((m) => m.active).length;
    const resting = total - active;
    const avgSkills =
      total > 0
        ? (maintainers.reduce((sum, m) => sum + m.skills.length, 0) / total).toFixed(1)
        : "0";
    return { total, active, resting, avgSkills };
  }, [maintainers]);

  const getTodayOrders = (maintainerId: string) => {
    const today = new Date();
    return orders.filter(
      (o) =>
        o.maintainerId === maintainerId &&
        o.status !== "cancelled" &&
        isSameDay(new Date(o.startTime), today)
    ).length;
  };

  const getWeekOrders = (maintainerId: string) => {
    const now = new Date();
    const startOfWeek = getStartOfWeek(now);
    const endOfWeek = getEndOfWeek(now);
    return orders.filter((o) => {
      const orderDate = new Date(o.startTime);
      return (
        o.maintainerId === maintainerId &&
        o.status !== "cancelled" &&
        orderDate >= startOfWeek &&
        orderDate <= endOfWeek
      );
    }).length;
  };

  const handleFormChange = (field: keyof FormData, value: string | string[]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const toggleSkill = (skill: string) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter((s) => s !== skill)
        : [...prev.skills, skill],
    }));
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (trimmed && !formData.skills.includes(trimmed)) {
      setFormData((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
      setCustomSkill("");
    }
  };

  const removeSkill = (skill: string) => {
    setFormData((prev) => ({ ...prev, skills: prev.skills.filter((s) => s !== skill) }));
  };

  const openCreateModal = () => {
    setFormData(defaultFormData);
    setCustomSkill("");
    setIsCreateModalOpen(true);
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setFormData(defaultFormData);
    setCustomSkill("");
  };

  const openEditModal = (maintainer: Maintainer) => {
    setEditingMaintainer(maintainer);
    setFormData({
      name: maintainer.name,
      phone: maintainer.phone,
      skills: [...maintainer.skills],
      workStartTime: maintainer.workStartTime,
      workEndTime: maintainer.workEndTime,
    });
    setCustomSkill("");
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingMaintainer(null);
    setFormData(defaultFormData);
    setCustomSkill("");
  };

  const openDeleteModal = (maintainer: Maintainer) => {
    setDeletingMaintainer(maintainer);
    setIsDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setDeletingMaintainer(null);
  };

  const handleCreate = () => {
    if (!formData.name.trim() || !formData.phone.trim()) return;
    addMaintainer({
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      skills: formData.skills,
      workStartTime: formData.workStartTime,
      workEndTime: formData.workEndTime,
      active: true,
    });
    closeCreateModal();
  };

  const handleEdit = () => {
    if (!editingMaintainer || !formData.name.trim() || !formData.phone.trim()) return;
    updateMaintainer(editingMaintainer.id, {
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      skills: formData.skills,
      workStartTime: formData.workStartTime,
      workEndTime: formData.workEndTime,
    });
    closeEditModal();
  };

  const handleDelete = () => {
    if (!deletingMaintainer) return;
    deleteMaintainer(deletingMaintainer.id);
    closeDeleteModal();
  };

  const isFormValid = formData.name.trim() && formData.phone.trim();
  const timeSlots = generateTimeSlots();

  const renderSkillSelector = () => (
    <div>
      <label className="label-text">
        <Award className="w-4 h-4 inline mr-1" />技能
      </label>
      <div className="flex flex-wrap gap-2 mb-3">
        {SKILL_PRESETS.map((skill) => (
          <button
            key={skill}
            type="button"
            onClick={() => toggleSkill(skill)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
              formData.skills.includes(skill)
                ? "bg-gradient-to-r from-deep-500 to-aqua-500 text-white shadow-md"
                : "bg-white border border-ink-200 text-ink-600 hover:border-aqua-300 hover:text-aqua-600"
            }`}
          >
            {skill}
          </button>
        ))}
      </div>
      <div className="flex gap-2 mb-3">
        <input
          type="text"
          value={customSkill}
          onChange={(e) => setCustomSkill(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustomSkill())}
          placeholder="输入自定义技能..."
          className="input-field flex-1"
        />
        <button
          type="button"
          onClick={addCustomSkill}
          className="btn-secondary px-4"
          disabled={!customSkill.trim()}
        >
          添加
        </button>
      </div>
      {formData.skills.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-ink-50">
          {formData.skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-aqua-100 text-aqua-700 text-sm font-medium"
            >
              {skill}
              <button
                type="button"
                onClick={() => removeSkill(skill)}
                className="ml-1 hover:text-aqua-900"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );

  const renderForm = (onSubmit: () => void, submitLabel: string) => (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label-text">
            <UserCog className="w-4 h-4 inline mr-1" />姓名
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => handleFormChange("name", e.target.value)}
            placeholder="请输入姓名"
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">
            <Phone className="w-4 h-4 inline mr-1" />电话
          </label>
          <input
            type="text"
            value={formData.phone}
            onChange={(e) => handleFormChange("phone", e.target.value)}
            placeholder="请输入联系电话"
            className="input-field"
          />
        </div>
      </div>

      {renderSkillSelector()}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label-text">
            <Clock className="w-4 h-4 inline mr-1" />工作开始时间
          </label>
          <select
            value={formData.workStartTime}
            onChange={(e) => handleFormChange("workStartTime", e.target.value)}
            className="input-field"
          >
            {timeSlots.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-text">
            <Clock className="w-4 h-4 inline mr-1" />工作结束时间
          </label>
          <select
            value={formData.workEndTime}
            onChange={(e) => handleFormChange("workEndTime", e.target.value)}
            className="input-field"
          >
            {timeSlots.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button onClick={isEditModalOpen ? closeEditModal : closeCreateModal} className="btn-secondary">
          取消
        </button>
        <button
          onClick={onSubmit}
          disabled={!isFormValid}
          className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          <Plus className="w-4 h-4" />
          {submitLabel}
        </button>
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="维护师管理"
        subtitle="管理维护师信息、技能配置与工作状态"
        actions={
          <button onClick={openCreateModal} className="btn-primary">
            <Plus className="w-4 h-4" />
            新建维护师
          </button>
        }
      />

      <div className="grid grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={Users}
          label="维护师总数"
          value={stats.total}
          trend="全部人员"
          gradient="bg-gradient-to-br from-deep-500 to-deep-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={UserCheck}
          label="活跃维护师"
          value={stats.active}
          trend="在岗中"
          gradient="bg-gradient-to-br from-emerald-500 to-green-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={UserX}
          label="休息中"
          value={stats.resting}
          trend="已停用"
          gradient="bg-gradient-to-br from-coral-500 to-orange-600"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={Award}
          label="平均技能数"
          value={stats.avgSkills}
          trend="项/人"
          gradient="bg-gradient-to-br from-violet-500 to-purple-700"
          iconBg="bg-white/20"
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {maintainers.map((maintainer) => (
          <div
            key={maintainer.id}
            className={`glass-card p-5 transition-all duration-300 hover:shadow-2xl hover:scale-[1.01] ${
              !maintainer.active ? "opacity-60" : ""
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-deep-400 to-aqua-500 flex items-center justify-center text-white text-lg font-bold shadow-lg">
                  {maintainer.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-ink-900 text-lg">{maintainer.name}</h3>
                  <div className="flex items-center gap-1 text-sm text-ink-500 mt-0.5">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{maintainer.phone}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => toggleActive(maintainer.id)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  maintainer.active ? "bg-emerald-500" : "bg-ink-300"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    maintainer.active ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-4 min-h-[32px]">
              {maintainer.skills.length > 0 ? (
                maintainer.skills.slice(0, 4).map((skill) => (
                  <span
                    key={skill}
                    className="chip bg-aqua-50 text-aqua-700 border border-aqua-100"
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <span className="text-sm text-ink-400">暂无技能标签</span>
              )}
              {maintainer.skills.length > 4 && (
                <span className="chip bg-ink-100 text-ink-500">+{maintainer.skills.length - 4}</span>
              )}
            </div>

            <div className="flex items-center gap-2 text-sm text-ink-500 mb-4">
              <Clock className="w-4 h-4" />
              <span>
                {maintainer.workStartTime} - {maintainer.workEndTime}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-ink-50/80 mb-4">
              <div className="text-center">
                <p className="text-2xl font-bold font-display text-deep-600">{getTodayOrders(maintainer.id)}</p>
                <p className="text-xs text-ink-500 mt-0.5">今日派单</p>
              </div>
              <div className="w-px h-8 bg-ink-200" />
              <div className="text-center">
                <p className="text-2xl font-bold font-display text-aqua-600">{getWeekOrders(maintainer.id)}</p>
                <p className="text-xs text-ink-500 mt-0.5">本周派单</p>
              </div>
              <div className="w-px h-8 bg-ink-200" />
              <div className="text-center">
                <p className="text-2xl font-bold font-display text-violet-600">{maintainer.skills.length}</p>
                <p className="text-xs text-ink-500 mt-0.5">技能数</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => openEditModal(maintainer)}
                className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-ink-200 text-ink-600 font-medium hover:bg-aqua-50 hover:border-aqua-300 hover:text-aqua-600 transition-all"
              >
                <Edit3 className="w-4 h-4" />
                编辑
              </button>
              <button
                onClick={() => openDeleteModal(maintainer)}
                className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-ink-200 text-ink-600 font-medium hover:bg-red-50 hover:border-red-300 hover:text-red-600 transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {maintainers.length === 0 && (
          <div className="col-span-full glass-card p-12 text-center">
            <UserCog className="w-16 h-16 mx-auto mb-4 text-ink-300" />
            <p className="text-lg font-medium text-ink-500 mb-2">暂无维护师数据</p>
            <p className="text-sm text-ink-400 mb-4">点击右上角按钮添加第一位维护师</p>
            <button onClick={openCreateModal} className="btn-primary">
              <Plus className="w-4 h-4" />
              新建维护师
            </button>
          </div>
        )}
      </div>

      <Modal open={isCreateModalOpen} onClose={closeCreateModal} title="新建维护师">
        {renderForm(handleCreate, "确认创建")}
      </Modal>

      <Modal open={isEditModalOpen} onClose={closeEditModal} title="编辑维护师">
        {renderForm(handleEdit, "确认修改")}
      </Modal>

      <Modal open={isDeleteModalOpen} onClose={closeDeleteModal} title="删除确认">
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-red-50 border border-red-100">
            <div className="flex items-start gap-3">
              <Trash2 className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-700 mb-1">确定要删除该维护师吗？</p>
                <p className="text-sm text-red-600">
                  此操作不可撤销，删除后「{deletingMaintainer?.name}」的所有信息将被清除。
                </p>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={closeDeleteModal} className="btn-secondary">
              取消
            </button>
            <button onClick={handleDelete} className="btn-danger">
              <Trash2 className="w-4 h-4" />
              确认删除
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
