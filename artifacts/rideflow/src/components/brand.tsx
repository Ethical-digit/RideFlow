export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#1a56db" />
      <rect x="14" y="14" width="36" height="30" rx="7" fill="#fff" />
      <rect x="18" y="19" width="28" height="11" rx="3" fill="#1a56db" />
      <circle cx="22" cy="38" r="2.6" fill="#1a56db" />
      <circle cx="42" cy="38" r="2.6" fill="#1a56db" />
      <rect x="18" y="47" width="6" height="5" rx="2" fill="#fff" />
      <rect x="40" y="47" width="6" height="5" rx="2" fill="#fff" />
      <circle cx="52" cy="12" r="6" fill="#f59e0b" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2" data-testid="logo">
      <LogoMark size={30} />
      <span className={`font-display font-extrabold text-[17px] tracking-tight ${light ? "text-white" : "text-slate-900"}`}>
        OAU <span className={light ? "text-amber-300" : "text-[#1a56db]"}>RideFlow</span>
      </span>
    </span>
  );
}
