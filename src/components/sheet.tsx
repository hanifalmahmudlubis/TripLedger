"use client";

import { X } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import { DoneContext } from "./action-form";

type Props = { trigger: ReactNode; triggerClass?: string; triggerLabel?: string; title: string; children: ReactNode };

/** Tombol yang membuka formulir di dalam dialog bawaan browser. */
export function Sheet({ trigger, triggerClass = "btn btn-plain", triggerLabel, title, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const heading = useId();

  function show() {
    setOpen(true);
    ref.current?.showModal();
  }

  return (
    <>
      <button type="button" className={triggerClass} aria-label={triggerLabel} onClick={show}>
        {trigger}
      </button>
      <dialog ref={ref} aria-labelledby={heading} onClose={() => setOpen(false)} className="max-h-[92dvh] w-[min(34rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl bg-surface p-5 text-left text-base font-normal text-ink sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={heading} className="pt-2 text-xl">
            {title}
          </h2>
          <button type="button" className="btn btn-icon -mr-2 hover:bg-road" aria-label="Tutup" onClick={() => ref.current?.close()}>
            <X aria-hidden size={22} />
          </button>
        </div>
        {/* Isi dibuat ulang setiap dibuka supaya selalu memakai data terbaru. */}
        <DoneContext value={() => ref.current?.close()}>{open && children}</DoneContext>
      </dialog>
    </>
  );
}
