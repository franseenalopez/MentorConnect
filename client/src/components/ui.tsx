import React from 'react';
import { X } from 'lucide-react';

export function RiskBadge({ level }: { level: 'Low' | 'Moderate' | 'High' | string }) {
  const styles =
    level === 'High'
      ? 'bg-rose-50 text-rose-800 border-rose-200'
      : level === 'Moderate'
      ? 'bg-[#FBF0DC] text-[#0F2A3D] border-[#EEB96E]'
      : 'bg-[#E5F2DA] text-[#0F2A3D] border-[#C0DE9D]';
  const label = level === 'High' ? 'At Risk' : level === 'Moderate' ? 'Needs Attention' : 'On Track';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles}`}>
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          level === 'High' ? 'bg-rose-500' : level === 'Moderate' ? 'bg-[#EEB96E]' : 'bg-[#138487]'
        }`}
      />
      {label}
    </span>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accent = 'indigo',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';
}) {
  const accentMap = {
    indigo: {
      card: 'border-[#1C4959]/15 bg-white',
      icon: 'bg-[#0F2A3D] text-[#EEB96E] shadow-sm',
      bar: 'from-[#0F2A3D] to-[#138487]',
    },
    emerald: {
      card: 'border-[#138487]/20 bg-white',
      icon: 'bg-[#138487] text-white shadow-sm',
      bar: 'from-[#138487] to-[#C0DE9D]',
    },
    amber: {
      card: 'border-[#EEB96E]/40 bg-white',
      icon: 'bg-[#EEB96E] text-[#0F2A3D] shadow-sm',
      bar: 'from-[#EEB96E] to-[#C0DE9D]',
    },
    rose: {
      card: 'border-rose-200 bg-white',
      icon: 'bg-rose-600 text-white shadow-sm',
      bar: 'from-rose-500 to-[#EEB96E]',
    },
    sky: {
      card: 'border-[#1C4959]/20 bg-white',
      icon: 'bg-[#1C4959] text-[#C0DE9D] shadow-sm',
      bar: 'from-[#1C4959] to-[#138487]',
    },
  };
  const theme = accentMap[accent];
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex items-start justify-between gap-4 ${theme.card}`}
    >
      <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${theme.bar}`} />
      <div className="pointer-events-none -right-6 -bottom-6 absolute w-24 h-24 rounded-full bg-[#138487] opacity-[0.04]" />
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D6370]">{label}</p>
        <p className="text-3xl font-extrabold tracking-tight text-[#0F2A3D] mt-1.5 tabular-nums">{value}</p>
        {subtext && <p className="text-xs font-medium text-[#3D6370] mt-1.5">{subtext}</p>}
      </div>
      <div className={`p-3 rounded-2xl shrink-0 ${theme.icon}`}>{icon}</div>
    </div>
  );
}

export function ProgressBar({ value, color = 'indigo' }: { value: number; color?: 'indigo' | 'emerald' | 'amber' | 'rose' }) {
  const pct = Math.max(0, Math.min(100, value));
  const barColor =
    color === 'emerald'
      ? 'bg-gradient-to-r from-[#138487] to-[#C0DE9D]'
      : color === 'amber'
      ? 'bg-gradient-to-r from-[#EEB96E] to-[#C0DE9D]'
      : color === 'rose'
      ? 'bg-gradient-to-r from-rose-600 to-rose-400'
      : 'bg-gradient-to-r from-[#0F2A3D] to-[#138487]';
  return (
    <div className="w-full h-2.5 bg-[#E6EFEA] rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-300 ${barColor}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2A3D]/60 backdrop-blur-[2px] p-4">
      <div className={`portal-theme bg-white text-[#0F2A3D] rounded-3xl border border-[#1C4959]/20 shadow-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}>
        <div className="h-1.5 bg-gradient-to-r from-[#0F2A3D] via-[#138487] to-[#EEB96E]" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1C4959]/15 bg-[#F2F7F4]">
          <h3 className="text-lg font-bold text-[#0F2A3D]">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#3D6370] hover:text-[#0F2A3D] hover:bg-[#C0DE9D]/40 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
