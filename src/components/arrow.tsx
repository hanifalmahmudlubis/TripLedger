/** Panah rambu yang melar mengikuti ruang. Digambar dari pembayar ke penerima. */
export function SignArrow() {
  return (
    <span aria-hidden className="flex min-w-8 flex-1 origin-left animate-draw items-center">
      <span className="h-1 flex-1 bg-current" />
      <svg viewBox="0 0 14 20" width="14" height="20" className="-ml-2 shrink-0">
        <path d="M2 2l9 8-9 8" fill="none" stroke="currentColor" strokeWidth="4" />
      </svg>
    </span>
  );
}
