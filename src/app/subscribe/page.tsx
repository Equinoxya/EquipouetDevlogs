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
    <div className="space-y-6">
      <h1 className="text-[2.2rem] font-bold leading-tight">Subscription</h1>
      <Suspense>
        <Status searchParams={searchParams} />
      </Suspense>
      <p><Link href="/devlog">Back to the devlog</Link></p>
    </div>
  );
}

async function Status({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { status } = await searchParams;
  return <p className="text-lg">{messages[String(status)] ?? messages.invalid}</p>;
}
