import type { ReactNode } from "react";
import { ActionForm, Hidden, SubmitButton, type ActionResult } from "./action-form";
import { Sheet } from "./sheet";

type Props = {
  action: (data: FormData) => Promise<ActionResult>;
  id: string;
  title: string;
  children: ReactNode;
  confirm: string;
  trigger: ReactNode;
  triggerLabel?: string;
  triggerClass?: string;
};

/** Konfirmasi sebelum menghapus atau membatalkan sesuatu. */
export function DeleteSheet({ action, id, title, children, confirm, ...trigger }: Props) {
  return (
    <Sheet title={title} {...trigger}>
      <ActionForm action={action} className="grid gap-5">
        <Hidden values={{ id }} />
        <div>{children}</div>
        <SubmitButton busy="Memproses…" className="btn btn-debt justify-self-start">{confirm}</SubmitButton>
      </ActionForm>
    </Sheet>
  );
}
