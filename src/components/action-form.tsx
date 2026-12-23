"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition, type ComponentProps, type FormEvent, type ReactNode } from "react";

export type ActionResult = { error?: string } | void;

const Pending = createContext(false);
/** Diisi oleh Sheet: dipanggil setelah aksi berhasil. */
export const DoneContext = createContext<() => void>(() => {});

export function FormError({ message }: { message: string | null }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) ref.current?.focus();
  }, [message]);
  if (!message) return null;
  return (
    <p ref={ref} role="alert" tabIndex={-1} className="rounded-lg border-l-4 border-debt bg-debt-soft px-3 py-2 font-semibold text-debt">
      {message}
    </p>
  );
}

/** Formulir yang mempertahankan isian bila server menolak. */
export function ActionForm({ action, children, ...props }: Omit<ComponentProps<"form">, "action"> & { action: (data: FormData) => Promise<ActionResult> }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const done = useContext(DoneContext);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setError(null);
    start(async () => {
      const result = await action(data);
      if (result?.error) setError(result.error);
      else done();
    });
  }

  return (
    <form {...props} onSubmit={submit}>
      <Pending value={pending}>
        <FormError message={error} />
        {children}
      </Pending>
    </form>
  );
}

export function SubmitButton({ children, className = "btn btn-signal", busy = "Menyimpan…", ...props }: ComponentProps<"button"> & { busy?: string }) {
  const pending = useContext(Pending);
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending} {...props}>
      {pending ? busy : children}
    </button>
  );
}

export function Hidden({ values }: { values: Record<string, string | number | null | undefined> }): ReactNode {
  return Object.entries(values).map(([name, value]) => (value == null ? null : <input key={name} type="hidden" name={name} value={value} />));
}
