import Link from "next/link";

export default function JoinSentPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Check your inbox</h1>
      <p>Your account is created. Use the link we sent you to confirm your email address and open your space. It expires in one hour.</p>
      <p className="text-sm text-muted">
        Nothing arrived? Look in your spam folder, or <Link href="/login" className="underline hover:text-foreground">sign in</Link> with your
        password after a minute: you&apos;ll get a new link.
      </p>
    </>
  );
}
