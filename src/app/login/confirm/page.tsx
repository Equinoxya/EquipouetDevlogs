import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/ActionForm";
import { confirmEmail } from "../actions";
import { TokenField } from "../TokenField";

// Opening the page doesn't use the link: some mailboxes open links on their own.
export default function ConfirmEmailPage({ searchParams }: PageProps<"/login/confirm">) {
  return (
    <div className="card mx-auto mt-12 max-w-sm space-y-4 p-8 text-center">
      <h1 className="text-2xl font-bold">Welcome</h1>
      <Suspense>
        <ActionForm action={confirmEmail}>
          <TokenField searchParams={searchParams} />
          <button type="submit" className="btn btn-primary w-full">Confirm my address</button>
        </ActionForm>
      </Suspense>
      <p className="text-sm text-muted">
        Link expired? <Link href="/login" className="underline hover:text-foreground">Sign in</Link> to get a new one.
      </p>
    </div>
  );
}
