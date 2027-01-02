import { PASSWORD_MIN } from "@/lib/join-labels";

// New password, typed twice.
export function PasswordFields() {
  return (
    <>
      <label className="block">
        <span className="text-sm font-bold">Password</span>
        <input name="password" type="password" required autoComplete="new-password" aria-describedby="password-help" className="field mt-1" />
      </label>
      <p id="password-help" className="text-sm text-muted">{PASSWORD_MIN} characters minimum. A few random words work well.</p>
      <label className="block">
        <span className="text-sm font-bold">Confirm password</span>
        <input name="confirmation" type="password" required autoComplete="new-password" className="field mt-1" />
      </label>
    </>
  );
}
