import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  badge?: string;
  trendColor?: 'emerald' | 'amber' | 'blue' | 'purple';
  progress?: {
    current: number;
    max: number;
  };
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  trendColor = 'emerald',
  progress,
}) => {
  const colorMap = {
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    blue: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  };

  const progressPercentage = progress
    ? Math.min(100, Math.round((progress.current / Math.max(1, progress.max)) * 100))
    : null;

  return (
    <div className="bg-[#14171A] border border-[#23272E] hover:border-[#2F343E] rounded-2xl p-4 transition-all shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl border ${colorMap[trendColor]}`}>
            <Icon className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">{title}</span>
        </div>
        {badge && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#1F232A] text-gray-300 border border-[#2B313B]">
            {badge}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <div className="text-2xl font-bold text-white tracking-tight">{value}</div>
      </div>

      {subtitle && <p className="mt-1 text-xs text-gray-400">{subtitle}</p>}

      {progressPercentage !== null && progress && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-gray-400 mb-1">
            <span>Window usage</span>
            <span className="font-semibold text-gray-200">
              {progress.current} / {progress.max} ({progressPercentage}%)
            </span>
          </div>
          <div className="w-full bg-[#1F232A] h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                progressPercentage > 85 ? 'bg-amber-400' : 'bg-emerald-500'
              }`}
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
