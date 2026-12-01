"use client";

import { useActionState, useState } from "react";
import { EyeOff, KeyRound, LockKeyhole, LogIn, UserRound } from "lucide-react";
import { loginAdmin } from "./actions";

export function AdminLoginForm() {
  const [state, formAction, isPending] = useActionState(loginAdmin, { error: "" });
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form className="admin-login-form" action={formAction}>
      <label>
        <span>Admin username</span>
        <span className="admin-input-wrap"><UserRound size={18} /><input name="username" autoComplete="username" required autoFocus /></span>
      </label>
      <label>
        <span>Password</span>
        <span className="admin-input-wrap">
          <KeyRound size={18} />
          <input name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required />
          <button
            className="admin-password-toggle"
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? (
              <EyeOff size={18} />
            ) : (
              <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5C21.27 7.61 17 4.5 12 4.5Z"
                />
                <circle cx="12" cy="12" r="4" fill="white" />
                <circle cx="12" cy="12" r="2" fill="currentColor" />
              </svg>
            )}
          </button>
        </span>
      </label>
      {state.error && <p className="admin-form-error" role="alert">{state.error}</p>}
      <button className="admin-primary-button" disabled={isPending}>
        {isPending ? <LockKeyhole size={17} /> : <LogIn size={17} />}
        {isPending ? "Signing in..." : "Sign in securely"}
      </button>
    </form>
  );
}
