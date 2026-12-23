import { useId, type ComponentProps, type ReactNode } from "react";

type FieldProps = { label: string; hint?: string; optional?: boolean; className?: string };

function Field({ id, label, hint, optional, className = "", children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> (opsional)</span>}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, hint, optional, className, ...props }: FieldProps & Omit<ComponentProps<"input">, "className">) {
  const id = useId();
  return (
    <Field {...{ id, label, hint, optional, className }}>
      <input id={id} className="control" required={!optional} aria-describedby={hint ? `${id}-hint` : undefined} autoComplete="off" {...props} />
    </Field>
  );
}

export function SelectField({ label, hint, optional, className, options, ...props }: FieldProps & Omit<ComponentProps<"select">, "className"> & { options: Record<string, string> }) {
  const id = useId();
  return (
    <Field {...{ id, label, hint, optional, className }}>
      <select id={id} className="control" aria-describedby={hint ? `${id}-hint` : undefined} {...props}>
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function NotesField({ label = "Catatan", className, ...props }: Partial<FieldProps> & Omit<ComponentProps<"textarea">, "className">) {
  const id = useId();
  return (
    <Field {...{ id, label, className }} optional>
      <textarea id={id} rows={3} className="control" {...props} />
    </Field>
  );
}
