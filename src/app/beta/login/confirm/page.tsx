import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/beta/ActionForm";
import { confirmLogin } from "../actions";

// Opening the page doesn't use the link: some mailboxes open links on their own.
export default function ConfirmLoginPage({ searchParams }: PageProps<"/beta/login/confirm">) {
  return (
    <div className="card mx-auto mt-12 max-w-sm space-y-4 p-8 text-center">
      <h1 className="text-2xl font-bold">Beta testers</h1>
      <Suspense>
        <ConfirmForm searchParams={searchParams} />
      </Suspense>
      <p className="text-sm">
        <Link href="/beta/login" className="text-muted underline hover:text-foreground">Get a new link</Link>
      </p>
    </div>
  );
}

async function ConfirmForm({ searchParams }: Readonly<Pick<PageProps<"/beta/login/confirm">, "searchParams">>) {
  const { token_hash } = await searchParams;
  return (
    <ActionForm action={confirmLogin}>
      <input type="hidden" name="token_hash" value={typeof token_hash === "string" ? token_hash : ""} />
      <button type="submit" className="btn btn-primary w-full">Sign in</button>
    </ActionForm>
  );
}
