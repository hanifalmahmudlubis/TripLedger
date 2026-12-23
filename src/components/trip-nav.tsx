"use client";

import { BedDouble, CalendarDays, ChartNoAxesColumn, Ellipsis, LayoutDashboard, Receipt, Scale, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const TABS = [
  { path: "", label: "Ringkasan", icon: LayoutDashboard, main: true },
  { path: "/itinerary", label: "Itinerary", icon: CalendarDays, main: true },
  { path: "/reservasi", label: "Reservasi", icon: BedDouble, main: false },
  { path: "/pengeluaran", label: "Pengeluaran", icon: Receipt, main: true },
  { path: "/anggaran", label: "Anggaran", icon: ChartNoAxesColumn, main: false },
  { path: "/saldo", label: "Saldo", icon: Scale, main: true },
  { path: "/peserta", label: "Peserta", icon: Users, main: false },
];

export function TripNav({ tripId }: { tripId: string }) {
  const pathname = usePathname();
  const base = `/trip/${tripId}`;
  const isActive = (path: string) => (path ? pathname.startsWith(base + path) : pathname === base);
  const more = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (more.current) more.current.open = false;
  }, [pathname]);

  const extra = TABS.filter((t) => !t.main);
  const extraActive = extra.some((t) => isActive(t.path));

  return (
    <>
      <nav aria-label="Bagian trip" className="hidden border-b border-line md:block">
        <ul className="flex gap-1">
          {TABS.map(({ path, label }) => (
            <li key={path}>
              <Link
                href={base + path}
                aria-current={isActive(path) ? "page" : undefined}
                className="flex min-h-12 items-center border-b-4 border-transparent px-3 pt-1 font-semibold text-muted hover:text-ink aria-[current]:border-sign aria-[current]:text-sign"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Bagian trip" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-5">
          {TABS.filter((t) => t.main).map(({ path, label, icon: Icon }) => (
            <li key={path}>
              <Link
                href={base + path}
                aria-current={isActive(path) ? "page" : undefined}
                className="flex min-h-15 flex-col items-center justify-center gap-1 border-t-4 border-transparent text-xs font-semibold text-muted aria-[current]:border-sign aria-[current]:text-sign"
              >
                <Icon aria-hidden size={21} />
                {label}
              </Link>
            </li>
          ))}
          <li>
            <details ref={more} className="group">
              <summary data-active={extraActive || undefined} className="flex min-h-15 flex-col items-center justify-center gap-1 border-t-4 border-transparent text-xs font-semibold text-muted data-active:border-sign data-active:text-sign">
                <Ellipsis aria-hidden size={21} />
                Lainnya
              </summary>
              <ul className="absolute bottom-full right-2 mb-2 w-52 overflow-hidden rounded-xl border-2 border-sign bg-surface">
                {extra.map(({ path, label, icon: Icon }) => (
                  <li key={path}>
                    <Link href={base + path} aria-current={isActive(path) ? "page" : undefined} className="flex min-h-12 items-center gap-3 px-4 font-semibold hover:bg-sign-soft aria-[current]:text-sign">
                      <Icon aria-hidden size={20} />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        </ul>
      </nav>
    </>
  );
}
