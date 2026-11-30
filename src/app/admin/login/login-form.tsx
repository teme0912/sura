"use client";

import { useActionState } from "react";
import { KeyRound, LockKeyhole, LogIn, UserRound } from "lucide-react";
import { loginAdmin } from "./actions";

export function AdminLoginForm() {
  const [state, formAction, isPending] = useActionState(loginAdmin, { error: "" });

  return (
    <form className="admin-login-form" action={formAction}>
      <label>
        <span>Admin username</span>
        <span className="admin-input-wrap"><UserRound size={18} /><input name="username" autoComplete="username" required autoFocus /></span>
      </label>
      <label>
        <span>Password</span>
        <span className="admin-input-wrap"><KeyRound size={18} /><input name="password" type="password" autoComplete="current-password" required /></span>
      </label>
      {state.error && <p className="admin-form-error" role="alert">{state.error}</p>}
      <button className="admin-primary-button" disabled={isPending}>
        {isPending ? <LockKeyhole size={17} /> : <LogIn size={17} />}
        {isPending ? "Signing in..." : "Sign in securely"}
      </button>
    </form>
  );
}
