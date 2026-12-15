"use client";
import { useActionState } from "react";
import { SubmitButton } from "@/components/SubmitButton";
import { resetOwnerPassword } from "../actions";

export function PasswordForm({ userId }: { userId: string }) {
  const [state, action] = useActionState(resetOwnerPassword, undefined);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="user_id" value={userId} />
      <div className="min-w-48 flex-1">
        <label className="label">New password (min 8)</label>
        <input name="password" type="text" required minLength={8} className="input" autoComplete="off" />
      </div>
      <SubmitButton className="btn btn-ghost">Reset password</SubmitButton>
      {state?.error && <p className="w-full text-sm text-red-600">{state.error}</p>}
      {state?.ok && <p className="w-full text-sm text-green-700">{state.ok}</p>}
    </form>
  );
}
