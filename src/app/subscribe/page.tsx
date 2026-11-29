import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Subscription" };

const messages: Record<string, string> = {
  confirmed: "You're in! You'll get the next big posts by email.",
  unsubscribed: "You've been unsubscribed. See you around!",
  invalid: "This link is invalid or has already been used.",
};

export default function SubscribePage({ searchParams }: PageProps<"/subscribe">) {
  return (
    <div className="card mx-auto mt-12 max-w-lg space-y-4 p-8 text-center">
      <h1 className="text-3xl font-black">Subscription</h1>
      <Suspense>
        <Status searchParams={searchParams} />
      </Suspense>
      <Link href="/devlog" className="btn btn-primary">Back to the devlog</Link>
    </div>
  );
}

async function Status({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { status } = await searchParams;
  return <p className="text-lg text-muted">{messages[String(status)] ?? messages.invalid}</p>;
}
