import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/ActionForm";
import { confirmLogin } from "../actions";

// Opening the page doesn't use the link: some mailboxes open links on their own.
export default function ConfirmLoginPage({ searchParams }: PageProps<"/login/confirm">) {
  return (
    <div className="card mx-auto mt-12 max-w-sm space-y-4 p-8 text-center">
      <h1 className="text-2xl font-bold">Welcome</h1>
      <Suspense>
        <ConfirmForm searchParams={searchParams} />
      </Suspense>
      <p className="text-sm">
        <Link href="/login" className="text-muted underline hover:text-foreground">Get a new link</Link>
      </p>
    </div>
  );
}

async function ConfirmForm({ searchParams }: Readonly<Pick<PageProps<"/login/confirm">, "searchParams">>) {
  const { token_hash, space } = await searchParams;
  return (
    <ActionForm action={confirmLogin}>
      <input type="hidden" name="token_hash" value={typeof token_hash === "string" ? token_hash : ""} />
      <input type="hidden" name="space" value={typeof space === "string" ? space : ""} />
      <button type="submit" className="btn btn-primary w-full">Sign in</button>
    </ActionForm>
  );
}
