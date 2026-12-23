import Link from "next/link";
import { SignOutButton } from "./auth-form";
import { Logo } from "./logo";

export function TopBar({ userName }: { userName: string }) {
  return (
    <header className="mx-auto flex w-full max-w-[1080px] items-center justify-between gap-3 px-4 py-3">
      <Link href="/trip" className="inline-flex min-h-11 items-center" aria-label="TripLedger, buka daftar trip">
        <Logo />
      </Link>
      <div className="flex min-w-0 items-center gap-1">
        <span className="hidden max-w-48 truncate font-semibold sm:block">{userName}</span>
        <SignOutButton />
      </div>
    </header>
  );
}
