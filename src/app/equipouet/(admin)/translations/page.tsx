import { Suspense } from "react";
import { ActionForm } from "@/components/ActionForm";
import { AgreementStatus } from "@/components/AgreementStatus";
import { FileList } from "@/components/translate/FileList";
import { XmlForm } from "@/components/translate/XmlForm";
import { Invitations } from "@/components/Invitations";
import { unconfirmedAccounts } from "@/lib/accounts";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/posts";
import { getLanguages, getSourceVersions, getTranslationFiles, getTranslators, type Language, type SourceVersion, type Translator } from "@/lib/translate";
import { LANGUAGE_STATUSES } from "@/lib/translate-labels";
import {
  createSourceUpload,
  deleteTranslator,
  publishSource,
  setTranslatorAccess,
  updateSourceNotes,
} from "./actions";

export default function AdminTranslationsPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Translations />
    </Suspense>
  );
}

const SMALL = "btn !px-4 !py-1.5 text-sm";

async function Translations() {
  await requireAdmin();
  const [versions, languages, translators, unconfirmed] = await Promise.all([
    getSourceVersions(),
    getLanguages(),
    getTranslators(),
    unconfirmedAccounts(),
  ]);

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-2xl font-black">English texts</h1>
        <details className="card p-5" open={!versions.length}>
          <summary className="cursor-pointer font-bold">Publish a version</summary>
          <p className="mt-2 text-sm text-muted">Languages marked as done go back to &quot;In progress&quot;.</p>
          <XmlForm createUpload={createSourceUpload} action={publishSource} className="mt-4 space-y-3">
            <label className="block">
              <span className="text-sm font-bold">Number</span>
              <input name="number" required maxLength={40} placeholder="0.9.1" className="field mt-1" />
            </label>
            <NotesField />
          </XmlForm>
        </details>
        {versions.map((v, i) => <Source key={v.id} version={v} current={i === 0} />)}
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-black">Languages</h2>
        {languages.map((l) => (
          <LanguageCard key={l.id} language={l} translator={translators.find((t) => t.active && t.languages.id === l.id)} current={versions.at(0)} />
        ))}
        {!languages.length && <p className="card px-5 py-6 text-muted">No languages yet. Invite a translator to add one.</p>}
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-black">Translators <span className="text-muted">({translators.length})</span></h2>
        <Invitations space="translate" />
        {translators.map((t) => <TranslatorCard key={t.user_id} translator={t} unconfirmed={unconfirmed.has(t.user_id)} />)}
      </section>
    </div>
  );
}

function NotesField({ notes }: Readonly<{ notes?: string }>) {
  return (
    <label className="block">
      <span className="text-sm font-bold">What changed (Markdown)</span>
      <textarea name="notes" maxLength={10000} rows={4} defaultValue={notes} className="field mt-1" />
    </label>
  );
}

function Source({ version, current }: Readonly<{ version: SourceVersion; current: boolean }>) {
  return (
    <details className="card p-5">
      <summary className="cursor-pointer font-bold">
        {version.number} <span className="font-normal text-muted">· {formatDate(version.created_at)}</span> {current && <span className="tag">Current</span>}
      </summary>
      <ActionForm action={updateSourceNotes} className="mt-4 space-y-3">
        <input type="hidden" name="id" value={version.id} />
        <NotesField notes={version.notes} />
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary">Save</button>
          <a href={`/equipouet/files/source/${version.id}`} className="btn">Download</a>
        </div>
      </ActionForm>
    </details>
  );
}

async function LanguageCard({ language, translator, current }: Readonly<{ language: Language; translator?: Translator; current?: SourceVersion }>) {
  const files = await getTranslationFiles(language.id);
  const last = files.at(0);
  return (
    <article id={`language-${language.id}`} className="card scroll-mt-20 space-y-3 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="flex-1 text-lg font-bold">{language.name}</h3>
        {last && last.versionId !== current?.id && <span className="tag">Outdated ({last.version})</span>}
        <span className="tag">{LANGUAGE_STATUSES[language.status]}</span>
      </div>
      <p className="text-sm text-muted">
        {translator ? translator.pseudo : "No translator"}
        {last && ` · last file ${formatDate(last.created_at)}, English ${last.version}`}
      </p>
      <details>
        <summary className="cursor-pointer text-sm text-muted">Files ({files.length})</summary>
        <FileList files={files} path="/equipouet/files" />
      </details>
    </article>
  );
}

function TranslatorCard({ translator: t, unconfirmed }: Readonly<{ translator: Translator; unconfirmed: boolean }>) {
  return (
    <article className="card space-y-3 p-5">
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-bold">{t.pseudo}</span>
        <span className="flex-1 text-sm text-muted">{t.languages.name} · {t.network && `${t.network} · `}{t.email} · {formatDate(t.created_at)}</span>
        {unconfirmed && <span className="tag">Email not confirmed</span>}
        {!t.active && <span className="tag">No access</span>}
      </p>
      <AgreementStatus space="translate" member={t} />
      <div className="flex flex-wrap items-start gap-3">
        <ActionForm action={setTranslatorAccess} className="space-y-2">
          <input type="hidden" name="id" value={t.user_id} />
          <button type="submit" name="active" value={String(!t.active)} className={SMALL}>{t.active ? "Remove access" : "Restore access"}</button>
        </ActionForm>
        <ActionForm action={deleteTranslator} confirm={`Delete ${t.pseudo}? Their files stay.`} className="space-y-2">
          <input type="hidden" name="id" value={t.user_id} />
          <button type="submit" className={`${SMALL} text-red-400`}>Delete</button>
        </ActionForm>
      </div>
    </article>
  );
}
