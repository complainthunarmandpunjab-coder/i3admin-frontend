import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  subtitle?: string;
  trend?: string;
  trendPositive?: boolean;
  accentColor?: 'blue' | 'emerald' | 'amber' | 'purple' | 'rose' | 'slate';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  subtitle,
  trend,
  trendPositive = true,
  accentColor = 'blue'
}) => {
  const borderColors = {
    blue: 'border-l-blue-500 text-blue-600 bg-blue-50',
    emerald: 'border-l-emerald-500 text-emerald-600 bg-emerald-50',
    amber: 'border-l-amber-500 text-amber-600 bg-amber-50',
    purple: 'border-l-purple-500 text-purple-600 bg-purple-50',
    rose: 'border-l-rose-500 text-rose-600 bg-rose-50',
    slate: 'border-l-slate-500 text-slate-600 bg-slate-100'
  };

  return (
    <div className={`bg-white p-5 rounded-xl border border-slate-200 border-l-4 ${borderColors[accentColor].split(' ')[0]} shadow-2xs hover:shadow-xs transition-shadow`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">{value}</h3>
        </div>
        <div className={`p-3 rounded-lg ${borderColors[accentColor].split(' ').slice(1).join(' ')}`}>
          {icon}
        </div>
      </div>
      {(subtitle || trend) && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          {subtitle && <span className="text-slate-500">{subtitle}</span>}
          {trend && (
            <span className={`font-semibold ${trendPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
