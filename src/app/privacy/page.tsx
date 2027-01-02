import type { Metadata } from "next";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  const mail = <a href={`mailto:${site.contact}`}>{site.contact}</a>;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <article className="card p-6 sm:p-10">
        <h1 className="text-3xl font-bold tracking-tight">Privacy policy</h1>
        <p className="mt-2 text-sm text-muted">Last updated: January 2, 2027</p>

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
            <strong>If you leave a comment</strong>, the site stores the name you choose, your message,
            the post it belongs to and the date. No email address and no IP address are stored. Your name
            and message are published right away (the site owner can remove a comment at any time).
          </p>
          <p>
            <strong>If you like a post</strong>, the site stores a random identifier, the post and the
            date. Your browser keeps the same identifier so you can remove your like. A new one is created
            for each post, so your likes can&apos;t be linked together or to you.
          </p>
          <p>
            <strong>If you are a beta tester</strong>, the site stores your email address, your nickname,
            the social network where Equipouet knows you, your sign-in dates, the version of the confidentiality agreement you accepted and when, and the bugs you report with their
            screenshots. The other testers see your nickname, your bugs and your screenshots, never your email or your network.
          </p>
          <p>
            <strong>If you are a translator</strong>, the site stores your email address, your nickname,
            the social network where Equipouet knows you, your language, your sign-in dates, the version of the confidentiality agreement you accepted and when, and the files you send. Someone who takes over your
            language sees your nickname and your files, never your email or your network.
          </p>
          <p>
            <strong>If you have an account</strong>, your password is hashed: nobody can read it, not even the site owner.
            To protect the accounts, the site counts the failed sign-ins for an email address and remembers when it last sent it
            an email. This is saved with a hash of the address, not the address itself. The site owner can add a note to an invitation,
            to remember who it is for.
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
          <p>
            Comments are published so readers can discuss the posts. The legal basis is your consent:
            you choose to post one, and what to write in it.
          </p>
          <p>
            Beta testers&apos; and translators&apos; data is used only to run the beta and the translations:
            signing in, contacting you if there is a problem, following the progress, fixing bugs and adding the translations to the mod. The legal basis is your consent: you agree to take part, and you can stop at any time.
          </p>

          <h2>How long it is kept</h2>
          <ul>
            <li>Confirmed subscriptions: until you unsubscribe.</li>
            <li>Subscriptions never confirmed: deleted automatically after 7 days.</li>
            <li>Comments: as long as the post is online, or until you ask for them to be removed.</li>
            <li>Likes: as long as the post is online, or until you remove them.</li>
            <li>
              Beta testers: until you leave the beta or ask for deletion. Your account and email are
              then deleted. Your bug reports stay, without your nickname, unless you ask for them to be removed.
            </li>
            <li>
              Translators: until you leave or ask for deletion. Your account and email are then deleted. Your
              files stay, without your nickname, unless you ask for them to be removed.
            </li>
            <li>Failed sign-ins: 30 days after the last one. They are then deleted at the next sign-in on the site.</li>
            <li>Invitations: 30 days after they expire. They are then deleted when the next one is created.</li>
          </ul>

          <h2>Who processes it</h2>
          <p>Your data is never sold or shared. It is handled by these services, only to run the site:</p>
          <ul>
            <li><strong>Supabase</strong>: database, sign-in, bug screenshots and translation files (servers in London, UK).</li>
            <li><strong>Resend</strong>: sending the emails (United States).</li>
            <li><strong>Vercel</strong>: hosting the site (United States).</li>
            <li><strong>Google Drive</strong>: sharing the mod with beta testers, through their Google account (United States).</li>
          </ul>
          <p>
            Transfers outside the EU are covered by the European Commission&apos;s standard contractual
            clauses or adequacy decisions.
          </p>

          <h2>Cookies</h2>
          <p>
            The only cookies are the ones that keep the site owner, the beta testers and the translators signed in. They are
            strictly necessary and never set for other visitors, so there is no cookie banner.
          </p>
          <p>
            If you like a post, your browser remembers it in its local storage. This is only used to show
            your like and let you remove it.
          </p>
          <p>
            The Ko-fi and social media buttons are plain links: nothing is loaded from those services
            until you click.
          </p>

          <h2>Your rights</h2>
          <p>
            You can unsubscribe at any time with the link at the bottom of every email, which deletes your
            address right away. To have a comment removed, or to access, correct or delete your data, write to{" "}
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
