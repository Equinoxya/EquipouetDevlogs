import { ActionForm } from "@/components/beta/ActionForm";
import { requestLoginLink } from "./actions";

export default function BetaLoginPage() {
  return (
    <div className="card mx-auto mt-12 max-w-sm space-y-4 p-8">
      <h1 className="text-2xl font-bold">Beta testers</h1>
      <p className="text-muted">Enter the email address you were invited with. You&apos;ll receive a link to sign in.</p>
      <ActionForm action={requestLoginLink}>
        <input name="email" type="email" required maxLength={254} placeholder="Email" aria-label="Email" autoComplete="email" className="field" />
        <button type="submit" className="btn btn-dark w-full">Send me a link</button>
      </ActionForm>
    </div>
  );
}
