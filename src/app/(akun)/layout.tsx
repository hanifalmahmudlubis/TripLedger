import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-6">
      <Link href="/" className="inline-flex min-h-11 items-center self-start">
        <Logo />
      </Link>
      <div className="my-auto rounded-2xl bg-surface p-6 sm:p-8">{children}</div>
    </main>
  );
}
