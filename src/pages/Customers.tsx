import { useState } from "react";
import { Users, Plus, Edit3, Trash2, Phone, MapPin, Fish, ChevronDown, ChevronUp, Crown, Star, User } from "lucide-react";
import { PageHeader } from "@/components/UI/PageHeader";
import { StatCard } from "@/components/UI/StatCard";
import { Modal } from "@/components/UI/Modal";
import { useCustomerStore } from "@/store/customerStore";
import { useQuotaStore } from "@/store/quotaStore";
import { AQUARIUM_TYPE_LABELS, TIER_LABELS } from "@/types";
import type { Customer, Aquarium, CustomerTier, AquariumType } from "@/types";

interface CustomerFormData {
  name: string;
  phone: string;
  address: string;
  tier: CustomerTier;
}

interface AquariumFormData {
  name: string;
  capacity: string;
  type: AquariumType;
  note: string;
}

const emptyCustomerForm: CustomerFormData = {
  name: "",
  phone: "",
  address: "",
  tier: "standard",
};

const emptyAquariumForm: AquariumFormData = {
  name: "",
  capacity: "",
  type: "freshwater",
  note: "",
};

export const Customers = () => {
  const customers = useCustomerStore((s) => s.customers);
  const addCustomer = useCustomerStore((s) => s.addCustomer);
  const updateCustomer = useCustomerStore((s) => s.updateCustomer);
  const deleteCustomer = useCustomerStore((s) => s.deleteCustomer);
  const addAquarium = useCustomerStore((s) => s.addAquarium);
  const updateAquarium = useCustomerStore((s) => s.updateAquarium);
  const deleteAquarium = useCustomerStore((s) => s.deleteAquarium);
  const getOrCreateQuota = useQuotaStore((s) => s.getOrCreateQuota);

  const [expandedCustomerId, setExpandedCustomerId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [aquariumModalOpen, setAquariumModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);
  const [editingAquarium, setEditingAquarium] = useState<Aquarium | null>(null);
  const [aquariumCustomerId, setAquariumCustomerId] = useState<string | null>(null);

  const [customerForm, setCustomerForm] = useState<CustomerFormData>(emptyCustomerForm);
  const [includeInitialAquarium, setIncludeInitialAquarium] = useState(false);
  const [initialAquarium, setInitialAquarium] = useState<AquariumFormData>(emptyAquariumForm);
  const [aquariumForm, setAquariumForm] = useState<AquariumFormData>(emptyAquariumForm);

  const stats = {
    total: customers.length,
    vip: customers.filter((c) => c.tier === "vip").length,
    premium: customers.filter((c) => c.tier === "premium").length,
    standard: customers.filter((c) => c.tier === "standard").length,
  };

  const getTierIcon = (tier: CustomerTier) => {
    if (tier === "vip") return <Crown className="w-3.5 h-3.5" />;
    if (tier === "premium") return <Star className="w-3.5 h-3.5" />;
    return <User className="w-3.5 h-3.5" />;
  };

  const getTierStyle = (tier: CustomerTier) => {
    if (tier === "vip") return "bg-gradient-to-r from-amber-400 to-yellow-500 text-white";
    if (tier === "premium") return "bg-gradient-to-r from-violet-500 to-purple-500 text-white";
    return "bg-ink-100 text-ink-600";
  };

  const openCreateModal = () => {
    setCustomerForm(emptyCustomerForm);
    setIncludeInitialAquarium(false);
    setInitialAquarium(emptyAquariumForm);
    setCreateModalOpen(true);
  };

  const openEditModal = (customer: Customer) => {
    setEditingCustomer(customer);
    setCustomerForm({
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
      tier: customer.tier,
    });
    setEditModalOpen(true);
  };

  const openDeleteModal = (customer: Customer) => {
    setDeletingCustomer(customer);
    setDeleteModalOpen(true);
  };

  const openAddAquariumModal = (customerId: string) => {
    setAquariumCustomerId(customerId);
    setEditingAquarium(null);
    setAquariumForm(emptyAquariumForm);
    setAquariumModalOpen(true);
  };

  const openEditAquariumModal = (customerId: string, aquarium: Aquarium) => {
    setAquariumCustomerId(customerId);
    setEditingAquarium(aquarium);
    setAquariumForm({
      name: aquarium.name,
      capacity: String(aquarium.capacity),
      type: aquarium.type,
      note: aquarium.note || "",
    });
    setAquariumModalOpen(true);
  };

  const handleCreateCustomer = () => {
    if (!customerForm.name.trim() || !customerForm.phone.trim() || !customerForm.address.trim()) return;

    const aquariums: Aquarium[] = [];
    if (includeInitialAquarium && initialAquarium.name.trim() && initialAquarium.capacity) {
      aquariums.push({
        id: "",
        name: initialAquarium.name.trim(),
        capacity: Number(initialAquarium.capacity),
        type: initialAquarium.type,
        note: initialAquarium.note.trim() || undefined,
      });
    }

    addCustomer({
      ...customerForm,
      aquariums,
    });

    setCreateModalOpen(false);
  };

  const handleEditCustomer = () => {
    if (!editingCustomer || !customerForm.name.trim() || !customerForm.phone.trim() || !customerForm.address.trim()) return;

    updateCustomer(editingCustomer.id, customerForm);
    setEditModalOpen(false);
    setEditingCustomer(null);
  };

  const handleDeleteCustomer = () => {
    if (!deletingCustomer) return;
    deleteCustomer(deletingCustomer.id);
    setDeleteModalOpen(false);
    setDeletingCustomer(null);
  };

  const handleSaveAquarium = () => {
    if (!aquariumCustomerId || !aquariumForm.name.trim() || !aquariumForm.capacity) return;

    const data = {
      name: aquariumForm.name.trim(),
      capacity: Number(aquariumForm.capacity),
      type: aquariumForm.type,
      note: aquariumForm.note.trim() || undefined,
    };

    if (editingAquarium) {
      updateAquarium(aquariumCustomerId, editingAquarium.id, data);
    } else {
      addAquarium(aquariumCustomerId, data);
    }

    setAquariumModalOpen(false);
    setEditingAquarium(null);
    setAquariumCustomerId(null);
  };

  const toggleExpand = (customerId: string) => {
    setExpandedCustomerId(expandedCustomerId === customerId ? null : customerId);
  };

  return (
    <div>
      <PageHeader
        title="客户管理"
        subtitle="管理所有客户信息和鱼缸配置"
        actions={
          <button
            onClick={openCreateModal}
            className="btn btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            新建客户
          </button>
        }
      />

      <div className="grid grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={Users}
          label="客户总数"
          value={stats.total}
          gradient="bg-gradient-to-br from-deep-500 to-deep-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={Crown}
          label="VIP客户"
          value={stats.vip}
          gradient="bg-gradient-to-br from-amber-400 to-orange-600"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={Star}
          label="高级客户"
          value={stats.premium}
          gradient="bg-gradient-to-br from-violet-500 to-purple-700"
          iconBg="bg-white/20"
        />
        <StatCard
          icon={User}
          label="普通客户"
          value={stats.standard}
          gradient="bg-gradient-to-br from-aqua-500 to-teal-700"
          iconBg="bg-white/20"
        />
      </div>

      <div className="grid grid-cols-2 gap-6">
        {customers.map((customer) => {
          const quota = getOrCreateQuota(customer.id);
          const quotaPct = quota.monthlyFreeQuota > 0 ? Math.min((quota.usedQuota / quota.monthlyFreeQuota) * 100, 100) : 0;
          const isExpanded = expandedCustomerId === customer.id;

          return (
            <div key={customer.id} className="glass-card overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-deep-400 to-aqua-500 flex items-center justify-center text-white font-semibold text-lg">
                      {customer.name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-lg text-ink-900">{customer.name}</h3>
                        <span className={`chip ${getTierStyle(customer.tier)} flex items-center gap-1`}>
                          {getTierIcon(customer.tier)}
                          {TIER_LABELS[customer.tier]}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-sm text-ink-500">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5" />
                          {customer.phone}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {customer.address}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(customer)}
                      className="w-9 h-9 rounded-lg hover:bg-ink-100 flex items-center justify-center text-ink-500 hover:text-deep-600 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => openDeleteModal(customer)}
                      className="w-9 h-9 rounded-lg hover:bg-red-50 flex items-center justify-center text-ink-500 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-6 mb-4">
                  <div className="flex items-center gap-2">
                    <Fish className="w-4 h-4 text-aqua-500" />
                    <span className="text-sm text-ink-600">
                      鱼缸数量：<span className="font-semibold text-ink-900">{customer.aquariums.length}</span>
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-ink-600">本月免费额度</span>
                    <span className="text-sm font-medium text-ink-900">
                      {quota.usedQuota} / {quota.monthlyFreeQuota} 次
                    </span>
                  </div>
                  <div className="h-2 bg-ink-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        quotaPct >= 100
                          ? "bg-gradient-to-r from-coral-500 to-red-500"
                          : quotaPct >= 70
                          ? "bg-gradient-to-r from-amber-400 to-orange-500"
                          : "bg-gradient-to-r from-deep-500 to-aqua-500"
                      }`}
                      style={{ width: `${quotaPct}%` }}
                    />
                  </div>
                </div>

                <button
                  onClick={() => toggleExpand(customer.id)}
                  className="mt-4 w-full flex items-center justify-center gap-1 py-2 text-sm text-deep-600 hover:text-deep-700 hover:bg-deep-50 rounded-lg transition-colors"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp className="w-4 h-4" />
                      收起鱼缸管理
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" />
                      展开鱼缸管理
                    </>
                  )}
                </button>
              </div>

              {isExpanded && (
                <div className="border-t border-ink-100 p-6 bg-ink-50/50">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-ink-900">鱼缸列表</h4>
                    <button
                      onClick={() => openAddAquariumModal(customer.id)}
                      className="btn btn-sm btn-outline flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      添加鱼缸
                    </button>
                  </div>

                  {customer.aquariums.length === 0 ? (
                    <div className="text-center py-8 text-ink-400">
                      <Fish className="w-10 h-10 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">暂无鱼缸，点击上方按钮添加</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {customer.aquariums.map((aquarium) => (
                        <div
                          key={aquarium.id}
                          className="p-4 rounded-xl bg-white border border-ink-100"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h5 className="font-medium text-ink-900">{aquarium.name}</h5>
                                <span className="chip chip-outline">
                                  {AQUARIUM_TYPE_LABELS[aquarium.type]}
                                </span>
                              </div>
                              <p className="text-sm text-ink-500 mb-1">容量：{aquarium.capacity} 升</p>
                              {aquarium.note && (
                                <p className="text-sm text-ink-400">备注：{aquarium.note}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => openEditAquariumModal(customer.id, aquarium)}
                                className="w-8 h-8 rounded-lg hover:bg-ink-100 flex items-center justify-center text-ink-500 hover:text-deep-600 transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => deleteAquarium(customer.id, aquarium.id)}
                                className="w-8 h-8 rounded-lg hover:bg-red-50 flex items-center justify-center text-ink-500 hover:text-red-500 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="新建客户"
      >
        <div className="space-y-4">
          <div>
            <label className="form-label">姓名</label>
            <input
              type="text"
              className="form-input"
              placeholder="请输入客户姓名"
              value={customerForm.name}
              onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
            />
          </div>
          <div>
            <label className="form-label">电话</label>
            <input
              type="text"
              className="form-input"
              placeholder="请输入联系电话"
              value={customerForm.phone}
              onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="form-label">地址</label>
            <input
              type="text"
              className="form-input"
              placeholder="请输入详细地址"
              value={customerForm.address}
              onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
            />
          </div>
          <div>
            <label className="form-label">客户等级</label>
            <select
              className="form-input"
              value={customerForm.tier}
              onChange={(e) => setCustomerForm({ ...customerForm, tier: e.target.value as CustomerTier })}
            >
              <option value="standard">普通客户</option>
              <option value="premium">高级客户</option>
              <option value="vip">VIP客户</option>
            </select>
          </div>

          <div className="pt-2 border-t border-ink-100">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeInitialAquarium}
                onChange={(e) => setIncludeInitialAquarium(e.target.checked)}
                className="w-4 h-4 rounded border-ink-300 text-deep-600 focus:ring-deep-500"
              />
              <span className="text-sm text-ink-700">添加初始鱼缸</span>
            </label>
          </div>

          {includeInitialAquarium && (
            <div className="p-4 rounded-xl bg-ink-50 space-y-4">
              <div>
                <label className="form-label">鱼缸名称</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="例如：客厅大缸"
                  value={initialAquarium.name}
                  onChange={(e) => setInitialAquarium({ ...initialAquarium, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">容量（升）</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="请输入容量"
                    value={initialAquarium.capacity}
                    onChange={(e) => setInitialAquarium({ ...initialAquarium, capacity: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label">类型</label>
                  <select
                    className="form-input"
                    value={initialAquarium.type}
                    onChange={(e) => setInitialAquarium({ ...initialAquarium, type: e.target.value as AquariumType })}
                  >
                    <option value="freshwater">淡水缸</option>
                    <option value="saltwater">海水缸</option>
                    <option value="planted">水草缸</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label">备注</label>
                <textarea
                  className="form-input"
                  rows={2}
                  placeholder="可选，备注信息"
                  value={initialAquarium.note}
                  onChange={(e) => setInitialAquarium({ ...initialAquarium, note: e.target.value })}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button className="btn btn-ghost" onClick={() => setCreateModalOpen(false)}>
              取消
            </button>
            <button
              className="btn btn-primary"
              onClick={handleCreateCustomer}
              disabled={!customerForm.name.trim() || !customerForm.phone.trim() || !customerForm.address.trim()}
            >
              创建客户
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setEditingCustomer(null);
        }}
        title="编辑客户"
      >
        <div className="space-y-4">
          <div>
            <label className="form-label">姓名</label>
            <input
              type="text"
              className="form-input"
              value={customerForm.name}
              onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
            />
          </div>
          <div>
            <label className="form-label">电话</label>
            <input
              type="text"
              className="form-input"
              value={customerForm.phone}
              onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="form-label">地址</label>
            <input
              type="text"
              className="form-input"
              value={customerForm.address}
              onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
            />
          </div>
          <div>
            <label className="form-label">客户等级</label>
            <select
              className="form-input"
              value={customerForm.tier}
              onChange={(e) => setCustomerForm({ ...customerForm, tier: e.target.value as CustomerTier })}
            >
              <option value="standard">普通客户</option>
              <option value="premium">高级客户</option>
              <option value="vip">VIP客户</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              className="btn btn-ghost"
              onClick={() => {
                setEditModalOpen(false);
                setEditingCustomer(null);
              }}
            >
              取消
            </button>
            <button
              className="btn btn-primary"
              onClick={handleEditCustomer}
              disabled={!customerForm.name.trim() || !customerForm.phone.trim() || !customerForm.address.trim()}
            >
              保存修改
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setDeletingCustomer(null);
        }}
        title="删除客户"
        maxWidth="max-w-md"
      >
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
            <Trash2 className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-lg font-semibold text-ink-900 mb-2">确认删除</h3>
          <p className="text-ink-500 mb-6">
            确定要删除客户 <span className="font-medium text-ink-900">{deletingCustomer?.name}</span> 吗？
            此操作不可撤销，关联的鱼缸信息也将一并删除。
          </p>
          <div className="flex justify-center gap-3">
            <button
              className="btn btn-ghost"
              onClick={() => {
                setDeleteModalOpen(false);
                setDeletingCustomer(null);
              }}
            >
              取消
            </button>
            <button className="btn btn-danger" onClick={handleDeleteCustomer}>
              确认删除
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={aquariumModalOpen}
        onClose={() => {
          setAquariumModalOpen(false);
          setEditingAquarium(null);
          setAquariumCustomerId(null);
        }}
        title={editingAquarium ? "编辑鱼缸" : "添加鱼缸"}
      >
        <div className="space-y-4">
          <div>
            <label className="form-label">鱼缸名称</label>
            <input
              type="text"
              className="form-input"
              placeholder="例如：客厅大缸"
              value={aquariumForm.name}
              onChange={(e) => setAquariumForm({ ...aquariumForm, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">容量（升）</label>
              <input
                type="number"
                className="form-input"
                placeholder="请输入容量"
                value={aquariumForm.capacity}
                onChange={(e) => setAquariumForm({ ...aquariumForm, capacity: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label">类型</label>
              <select
                className="form-input"
                value={aquariumForm.type}
                onChange={(e) => setAquariumForm({ ...aquariumForm, type: e.target.value as AquariumType })}
              >
                <option value="freshwater">淡水缸</option>
                <option value="saltwater">海水缸</option>
                <option value="planted">水草缸</option>
              </select>
            </div>
          </div>
          <div>
            <label className="form-label">备注</label>
            <textarea
              className="form-input"
              rows={2}
              placeholder="可选，备注信息"
              value={aquariumForm.note}
              onChange={(e) => setAquariumForm({ ...aquariumForm, note: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              className="btn btn-ghost"
              onClick={() => {
                setAquariumModalOpen(false);
                setEditingAquarium(null);
                setAquariumCustomerId(null);
              }}
            >
              取消
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSaveAquarium}
              disabled={!aquariumForm.name.trim() || !aquariumForm.capacity}
            >
              {editingAquarium ? "保存修改" : "添加鱼缸"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
