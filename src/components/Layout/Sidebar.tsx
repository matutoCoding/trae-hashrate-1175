import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  AlertTriangle,
  Wallet,
  Receipt,
  Users,
  UserCog,
  Fish,
} from "lucide-react";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "仪表盘" },
  { to: "/schedule", icon: CalendarDays, label: "维护排期" },
  { to: "/conflicts", icon: AlertTriangle, label: "冲突校验" },
  { to: "/quota", icon: Wallet, label: "额度管控" },
  { to: "/consumption", icon: Receipt, label: "消费明细" },
  { to: "/maintainers", icon: UserCog, label: "维护师管理" },
  { to: "/customers", icon: Users, label: "客户管理" },
];

export const Sidebar = () => {
  return (
    <aside className="w-64 h-screen sticky top-0 flex flex-col bg-gradient-to-b from-white/80 to-aqua-50/60 backdrop-blur-xl border-r border-white/60">
      <div className="p-6 border-b border-aqua-100/60">
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-deep-500 to-aqua-500 flex items-center justify-center shadow-lg shadow-deep-500/30">
            <Fish className="w-6 h-6 text-white" />
            <span className="absolute inset-0 rounded-2xl bg-white/20 animate-ripple" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-ink-900">水族管家</h1>
            <p className="text-xs text-ink-500">Aquarium Care Pro</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-thin">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "sidebar-link-active" : ""}`
            }
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-aqua-100/60">
        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-aqua-400 to-deep-500 flex items-center justify-center text-white font-semibold">
              管
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-ink-900 truncate">管理员</p>
              <p className="text-xs text-ink-500">运营调度中心</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
