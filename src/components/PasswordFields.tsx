"use client";

import { useState } from "react";
import { PASSWORD_RULES } from "@/lib/join-labels";

// New password, typed twice, with the rules ticked while typing.
export function PasswordFields() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const rules = [
    ...PASSWORD_RULES.map(({ label, test }) => ({ label, done: test(password) })),
    { label: "Both passwords match", done: password !== "" && password === confirmation },
  ];

  return (
    <>
      <label className="block">
        <span className="text-sm font-bold">Password</span>
        <input name="password" type="password" required autoComplete="new-password" aria-describedby="password-rules"
          onInput={(e) => setPassword(e.currentTarget.value)} className="field mt-1" />
      </label>
      <label className="block">
        <span className="text-sm font-bold">Confirm password</span>
        <input name="confirmation" type="password" required autoComplete="new-password"
          onInput={(e) => setConfirmation(e.currentTarget.value)} className="field mt-1" />
      </label>
      <ul id="password-rules" aria-label="Password rules" className="space-y-1 text-sm">
        {rules.map(({ label, done }) => (
          <li key={label} className={`flex items-center gap-2 ${done ? "font-semibold text-[var(--gold-bright)]" : "text-muted"}`}>
            <span aria-hidden className={`flex size-4 shrink-0 items-center justify-center rounded-full border text-[0.65rem] leading-none ${done ? "border-[var(--gold)] bg-[var(--gold)] text-[#17110a]" : "border-current"}`}>
              {done && "✓"}
            </span>
            {label}
            {done && <span className="sr-only">(done)</span>}
          </li>
        ))}
      </ul>
    </>
  );
}
