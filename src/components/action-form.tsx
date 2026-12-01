"use client";

import { useActionState, type ReactNode } from "react";
import type { FormState } from "@/app/actions/shop";
import { Button, cx } from "./ui";

/** Form bound to a server action that returns { error } or { ok }. */
export function ActionForm({
  action,
  children,
  submit = "บันทึก",
  className,
  inline,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  children: ReactNode;
  submit?: string;
  className?: string;
  inline?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={cx(inline ? "flex flex-wrap items-end gap-3" : "space-y-4", className)}>
      {children}
      <div className={cx("flex items-center gap-3", inline ? "" : "pt-1")}>
        <Button type="submit" disabled={pending} size={inline ? "md" : "md"}>
          {pending ? "กำลังบันทึก…" : submit}
        </Button>
        {state?.error && (
          <span role="alert" className="text-sm text-danger">
            {state.error}
          </span>
        )}
        {state?.ok && !pending && <span className="text-sm text-brand">{state.ok}</span>}
      </div>
    </form>
  );
}
