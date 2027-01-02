"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { CopyLink } from "@/components/CopyLink";
import type { FormState } from "@/lib/form";

type Props = Readonly<{
  action: (formData: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  // Clear the fields once saved (creation forms).
  reset?: boolean;
  // Ask before submitting.
  confirm?: string;
}>;

// Form that shows the action's message and keeps what was typed when it fails
// (a plain <form action> clears its fields every time).
export function ActionForm({ action, children, className = "space-y-3", reset, confirm }: Props) {
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();

  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || (confirm && !window.confirm(confirm))) return;
        const form = e.currentTarget;
        const formData = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(async () => {
          let result: FormState;
          try {
            result = await action(formData);
          } catch (error) {
            unstable_rethrow(error); // redirects are thrown
            result = { message: "Something went wrong, please try again." };
          }
          setState(result);
          if (result.ok && reset) form.reset();
          // Passwords are always typed again.
          if (!result.ok) {
            form.querySelectorAll<HTMLInputElement>("input[type=password]").forEach((input) => {
              input.value = "";
              input.dispatchEvent(new Event("input", { bubbles: true })); // updates the password checklist
            });
          }
        });
      }}
    >
      <fieldset disabled={pending} className="space-y-3">{children}</fieldset>
      {state.message && (
        <output className={`block text-sm font-semibold ${state.ok ? "text-[var(--gold-bright)]" : "text-red-400"}`}>
          {state.message}
        </output>
      )}
      {state.link && <CopyLink key={state.link} url={state.link} />}
    </form>
  );
}
