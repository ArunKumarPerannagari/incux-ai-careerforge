import React from 'react';
import { cn } from '../../lib/cn';

export function IncuXLogo({
  size = 34,
  showWordmark = true,
  className,
}: {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="incuxGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="55%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#incuxGrad)" />
        <rect
          x="2.75"
          y="2.75"
          width="34.5"
          height="34.5"
          rx="9.25"
          stroke="white"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        {/* Forge spark + ascending precision chevrons */}
        <path
          d="M12 26.5L19.5 13L23.5 19.5L28.5 12"
          stroke="white"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M24 12H28.5V16.5"
          stroke="white"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="26.5" r="2.2" fill="#E0E7FF" />
      </svg>
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
            IncuX <span className="text-indigo-500">AI</span>
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            CareerForge
          </span>
        </div>
      )}
    </div>
  );
}

export function HeroBlueprintIllustration() {
  return (
    <svg
      viewBox="0 0 520 380"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cardGlow" x1="0" y1="0" x2="520" y2="380" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <rect x="16" y="16" width="488" height="348" rx="22" fill="url(#cardGlow)" stroke="#6366F1" strokeOpacity="0.28" />
      {/* Top window bar */}
      <rect x="34" y="34" width="452" height="36" rx="10" fill="#0B1120" fillOpacity="0.88" stroke="#334155" strokeOpacity="0.4" />
      <circle cx="54" cy="52" r="4.5" fill="#EF4444" fillOpacity="0.8" />
      <circle cx="70" cy="52" r="4.5" fill="#F59E0B" fillOpacity="0.8" />
      <circle cx="86" cy="52" r="4.5" fill="#10B981" fillOpacity="0.8" />
      <rect x="180" y="45" width="160" height="14" rx="7" fill="#1E293B" />

      {/* Left metric ring card */}
      <rect x="34" y="86" width="210" height="164" rx="16" fill="#0B1120" fillOpacity="0.92" stroke="#4F46E5" strokeOpacity="0.35" />
      <circle cx="139" cy="158" r="44" stroke="#1E293B" strokeWidth="10" />
      <circle
        cx="139"
        cy="158"
        r="44"
        stroke="#6366F1"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray="215 280"
        transform="rotate(-90 139 158)"
      />
      <text x="139" y="163" textAnchor="middle" fill="#F8FAFC" fontSize="20" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
        Readiness
      </text>
      <rect x="64" y="218" width="150" height="10" rx="5" fill="#1E293B" />

      {/* Right skill bars */}
      <rect x="260" y="86" width="226" height="164" rx="16" fill="#0B1120" fillOpacity="0.92" stroke="#334155" strokeOpacity="0.5" />
      <rect x="280" y="108" width="110" height="10" rx="5" fill="#94A3B8" fillOpacity="0.45" />
      <rect x="280" y="132" width="184" height="12" rx="6" fill="#1E293B" />
      <rect x="280" y="132" width="142" height="12" rx="6" fill="#6366F1" />
      <rect x="280" y="160" width="184" height="12" rx="6" fill="#1E293B" />
      <rect x="280" y="160" width="124" height="12" rx="6" fill="#8B5CF6" />
      <rect x="280" y="188" width="184" height="12" rx="6" fill="#1E293B" />
      <rect x="280" y="188" width="160" height="12" rx="6" fill="#10B981" />
      <rect x="280" y="216" width="184" height="12" rx="6" fill="#1E293B" />
      <rect x="280" y="216" width="108" height="12" rx="6" fill="#06B6D4" />

      {/* Bottom pipeline bar */}
      <rect x="34" y="266" width="452" height="80" rx="16" fill="#0B1120" fillOpacity="0.92" stroke="#334155" strokeOpacity="0.5" />
      <rect x="54" y="288" width="94" height="36" rx="10" fill="#4F46E5" fillOpacity="0.22" stroke="#6366F1" strokeOpacity="0.5" />
      <rect x="164" y="288" width="94" height="36" rx="10" fill="#7C3AED" fillOpacity="0.22" stroke="#8B5CF6" strokeOpacity="0.5" />
      <rect x="274" y="288" width="94" height="36" rx="10" fill="#10B981" fillOpacity="0.18" stroke="#10B981" strokeOpacity="0.45" />
      <rect x="384" y="288" width="84" height="36" rx="10" fill="#1E293B" />
    </svg>
  );
}
