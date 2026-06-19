import { ReactNode } from "react";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  trend?: string;
  trendUp?: boolean;
  gradient: string;
  iconBg: string;
}

export const StatCard = ({
  icon: Icon,
  label,
  value,
  trend,
  trendUp,
  gradient,
  iconBg,
}: StatCardProps) => {
  return (
    <div className={`stat-card ${gradient} bubble-bg`}>
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-12 h-12 rounded-xl ${iconBg} flex items-center justify-center`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
          {trend && (
            <span
              className={`text-xs font-semibold px-2 py-1 rounded-full ${
                trendUp ? "bg-white/20 text-white" : "bg-white/20 text-white"
              }`}
            >
              {trend}
            </span>
          )}
        </div>
        <p className="text-white/80 text-sm font-medium">{label}</p>
        <p className="text-3xl font-bold text-white mt-1 font-display">{value}</p>
      </div>
    </div>
  );
};
