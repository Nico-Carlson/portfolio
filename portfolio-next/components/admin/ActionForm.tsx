"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/admin/actions";

type Props = {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  encType?: string;
  /** Ask before submitting (used for delete). */
  confirmMessage?: string;
  /** Clear the form after a successful save (used for "add new"). */
  resetOnSuccess?: boolean;
  /** Hide the success/error banner (used inside table rows). */
  quiet?: boolean;
};

export function ActionForm({
  action,
  children,
  className = "admin-form",
  encType,
  confirmMessage,
  resetOnSuccess,
  quiet,
}: Props) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state?.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={formAction}
      className={className}
      encType={encType}
      onSubmit={(e) => {
        if (confirmMessage && !window.confirm(confirmMessage)) e.preventDefault();
      }}
    >
      {!quiet && state?.ok && (
        <div className="alert alert-success" role="status">{state.ok}</div>
      )}
      {!quiet && state?.error && (
        <div className="alert alert-error" role="alert">{state.error}</div>
      )}
      {children}
    </form>
  );
}

export function SubmitButton({
  children,
  className = "btn btn-navy",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? "Working…" : children}
    </button>
  );
}
