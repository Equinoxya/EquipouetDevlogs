import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/ActionForm";
import { PasswordFields } from "@/components/PasswordFields";
import { choosePassword } from "../actions";
import { TokenField } from "../TokenField";

export default function ResetPasswordPage({ searchParams }: PageProps<"/login/reset">) {
  return (
    <div className="card mx-auto mt-12 max-w-sm space-y-4 p-8">
      <h1 className="text-2xl font-bold">Choose a new password</h1>
      <Suspense>
        <ActionForm action={choosePassword}>
          <TokenField searchParams={searchParams} />
          <PasswordFields />
          <button type="submit" className="btn btn-primary w-full">Save and sign in</button>
        </ActionForm>
      </Suspense>
      <p className="text-center text-sm">
        <Link href="/login/forgot" className="text-muted underline hover:text-foreground">Get a new link</Link>
      </p>
    </div>
  );
}
