"use client";

import { useActionState } from "react";
import { Lock } from "lucide-react";

import { login, type FormState } from "@/app/admin/actions";
import { buttonClass, inputClass, labelClass, Notice } from "@/components/admin/ui";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block space-y-1.5">
        <span className={labelClass}>Email</span>
        <input name="email" type="email" required autoFocus autoComplete="username" className={inputClass} />
      </label>
      <label className="block space-y-1.5">
        <span className={labelClass}>Password</span>
        <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </label>
      {state.error && <Notice>{state.error}</Notice>}
      <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
        <Lock className="size-4" aria-hidden="true" />
        {pending ? "Signing in…" : "Sign in"}
      </button>    </form>
  );
}
