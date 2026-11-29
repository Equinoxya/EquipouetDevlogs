import type { Metadata } from "next";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  const mail = <a href={`mailto:${site.contact}`}>{site.contact}</a>;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <article className="card p-6 sm:p-10">
        <h1 className="text-3xl font-black tracking-tight">Privacy policy</h1>
        <p className="mt-2 text-sm text-muted">Last updated: November 29, 2026</p>

        <div className="prose mt-8">
          <p>
            This site is the devlog of {site.name}. It collects as little personal data as possible.
            This page explains what is collected, why, and what you can do about it.
          </p>

          <h2>Who is responsible</h2>
          <p>
            {site.name}, reachable at {mail}.
          </p>

          <h2>What is collected</h2>
          <p>
            <strong>If you subscribe to the email updates</strong>, the site stores your email address,
            whether you confirmed it, and the date you signed up. Nothing else: no name, no tracking,
            no profiling.
          </p>
          <p>
            <strong>If you just read the site</strong>, nothing is stored about you. There are no
            analytics, no ads and no tracking cookies.
          </p>

          <h2>Why, and on what basis</h2>
          <p>
            Your email is used only to send you new devlog posts. The legal basis is your consent: you
            subscribe yourself, then confirm through a link sent to your inbox (double opt-in).
          </p>

          <h2>How long it is kept</h2>
          <ul>
            <li>Confirmed subscriptions: until you unsubscribe.</li>
            <li>Subscriptions never confirmed: deleted automatically after 7 days.</li>
          </ul>

          <h2>Who processes it</h2>
          <p>Your email is never sold or shared. It is handled by these services, only to run the site:</p>
          <ul>
            <li><strong>Supabase</strong>: database (servers in London, UK).</li>
            <li><strong>Resend</strong>: sending the emails (United States).</li>
            <li><strong>Vercel</strong>: hosting the site (United States).</li>
          </ul>
          <p>
            Transfers outside the EU are covered by the European Commission&apos;s standard contractual
            clauses or adequacy decisions.
          </p>

          <h2>Cookies</h2>
          <p>
            The only cookies are the ones that keep the site owner signed in to the admin area. They are
            strictly necessary and never set for visitors, so there is no cookie banner.
          </p>
          <p>
            The Ko-fi and social media buttons are plain links: nothing is loaded from those services
            until you click.
          </p>

          <h2>Your rights</h2>
          <p>
            You can unsubscribe at any time with the link at the bottom of every email, which deletes your
            address right away. You can also ask to access, correct or delete your data by writing to{" "}
            {mail}.
          </p>
          <p>
            If you think your rights are not respected, you can file a complaint with the CNIL
            (<a href="https://www.cnil.fr" target="_blank" rel="noreferrer">cnil.fr</a>) or your local
            data protection authority.
          </p>
        </div>
      </article>
    </div>
  );
}
