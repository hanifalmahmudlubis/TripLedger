export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-extrabold leading-none">
      <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden>
        <rect width="32" height="32" rx="7" fill="var(--color-sign)" />
        <rect x="2.5" y="2.5" width="27" height="27" rx="5" fill="none" stroke="var(--color-surface)" strokeWidth="1.5" />
        <path d="M8 12h14m-4.5-4.5L22 12l-4.5 4.5" fill="none" stroke="var(--color-surface)" strokeWidth="2.6" />
        <path d="M24 21H10m4.5-4.5L10 21l4.5 4.5" fill="none" stroke="var(--color-signal)" strokeWidth="2.6" />
      </svg>
      <span className="pt-1">TripLedger</span>
    </span>
  );
}
