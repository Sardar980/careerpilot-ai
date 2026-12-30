export function BrandMark({
  compact = false,
  light = false,
}: {
  compact?: boolean;
  light?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B162C] ring-1 ring-emerald-500/30 shadow-sm">
        <svg className="h-5 w-5" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path
            d="M14 44L27 18L36 35L50 20"
            stroke="#10B981"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M40 20H50V30"
            stroke="#10B981"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="44" r="4" fill="#FFFFFF" />
          <circle cx="27" cy="18" r="4" fill="#FFFFFF" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className={`font-display text-[15px] font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
            CAREERPILOT <span className="text-emerald-500">AI</span>
          </div>
          <div className={`text-[10px] font-medium tracking-wider uppercase ${light ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
            Mobeen Digital Solutions
          </div>
        </div>
      )}
    </div>
  );
}

export function BrandFooterStamp({ className = '' }: { className?: string }) {
  return (
    <div className={`text-center text-[11px] font-semibold tracking-[0.14em] uppercase text-slate-500 dark:text-slate-400 ${className}`}>
      CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS
    </div>
  );
}
