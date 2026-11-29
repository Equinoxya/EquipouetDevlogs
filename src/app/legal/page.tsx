import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Legal notice" };

export default function LegalPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <article className="card p-6 sm:p-10">
        <h1 className="text-3xl font-black tracking-tight">Legal notice</h1>

        <div className="prose mt-8">
          <h2>Publisher</h2>
          <p>
            This site is published by {site.name}, a private individual, as a non-professional
            personal project. As allowed by French law (LCEN, article 6), the publisher&apos;s identity
            has been provided to the host.
          </p>
          <p>
            Contact: <a href={`mailto:${site.contact}`}>{site.contact}</a>
          </p>

          <h2>Host</h2>
          <p>
            Vercel Inc.
            <br />
            440 N Barranca Ave #4133, Covina, CA 91723, United States
            <br />
            <a href="https://vercel.com" target="_blank" rel="noreferrer">vercel.com</a>
          </p>

          <h2>Fan project</h2>
          <p>
            Gortash Romance is an unofficial fan-made mod. It is not affiliated with or endorsed by
            Larian Studios. Baldur&apos;s Gate 3 and its characters are the property of their
            respective owners.
          </p>

          <h2>Personal data</h2>
          <p>
            See the <Link href="/privacy">privacy policy</Link>.
          </p>
        </div>
      </article>
    </div>
  );
}
