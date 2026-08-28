import React from "react";
import { AlertCircle } from "lucide-react";

export function Field({ label, error, hint, required, htmlFor, children }) {
  return (
    <div>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-ink">
          {label}
          {required && <span className="ml-0.5 text-danger" aria-hidden>*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger" role="alert">
          <AlertCircle className="size-3.5 shrink-0" aria-hidden /> {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-mist">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput({ label, error, hint, required, id, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={id}>
      <input id={id} aria-invalid={Boolean(error)} className="field-input" {...props} />
    </Field>
  );
}

export function Textarea({ label, error, hint, required, id, rows = 4, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={id}>
      <textarea id={id} rows={rows} aria-invalid={Boolean(error)} className="field-input resize-y" {...props} />
    </Field>
  );
}

export function Select({ label, error, hint, required, id, children, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={id}>
      <select id={id} aria-invalid={Boolean(error)} className="field-input appearance-none bg-white" {...props}>
        {children}
      </select>
    </Field>
  );
}
