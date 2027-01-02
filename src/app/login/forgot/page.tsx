import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { requestPasswordLink } from "../actions";

export default function ForgotPasswordPage() {
  return (
    <div className="card mx-auto mt-12 max-w-sm space-y-4 p-8">
      <h1 className="text-2xl font-bold">Forgot your password?</h1>
      <p className="text-muted">Enter your email address. You&apos;ll receive a link to choose a new one.</p>
      <ActionForm action={requestPasswordLink}>
        <input name="email" type="email" required maxLength={254} placeholder="Email" aria-label="Email" autoComplete="email" className="field" />
        <button type="submit" className="btn btn-dark w-full">Send me a link</button>
      </ActionForm>
      <p className="text-center text-sm">
        <Link href="/login" className="text-muted underline hover:text-foreground">Back to sign in</Link>
      </p>
    </div>
  );
}
