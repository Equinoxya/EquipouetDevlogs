import { Suspense } from "react";
import { ActionForm } from "@/components/ActionForm";
import { FileList } from "@/components/translate/FileList";
import { XmlForm } from "@/components/translate/XmlForm";
import { requireTranslator } from "@/lib/auth";
import { renderMarkdown } from "@/lib/markdown";
import { formatDate } from "@/lib/posts";
import { getSourceVersions, getTranslationFiles } from "@/lib/translate";
import { LANGUAGE_STATUSES } from "@/lib/translate-labels";
import { createTranslationUpload, sendTranslation, setLanguageStatus } from "../actions";

export default function TranslatePage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Translate />
    </Suspense>
  );
}

async function Translate() {
  const { translator } = await requireTranslator();
  const language = translator.languages;
  const [versions, files] = await Promise.all([getSourceVersions(), getTranslationFiles(language.id)]);
  const current = versions.at(0);
  if (!current) return <p className="card px-5 py-6 text-muted">Nothing to translate yet.</p>;
  const outdated = files.length > 0 && files[0].versionId !== current.id;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-black">{language.name}</h1>
      {outdated && (
        <p role="alert" className="border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-4 py-3 font-semibold">
          The English texts have changed: your last file is based on version {files[0].version}, the current one is {current.number}.
        </p>
      )}

      <section className="card space-y-4 p-6">
        <h2 className="section-title">English texts</h2>
        <p>Version <strong>{current.number}</strong> <span className="text-muted">· {formatDate(current.created_at)}</span></p>
        {current.notes && <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(current.notes).html }} />}
        <a href={`/translate/files/source/${current.id}`} className="btn btn-primary">Download the English texts</a>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="section-title">Your progress</h2>
        {/* The key shows the new status when it was changed elsewhere. */}
        <ActionForm key={language.status} action={setLanguageStatus}>
          <label className="block">
            <span className="text-sm font-bold">Status</span>
            <select name="status" defaultValue={language.status} className="field mt-1">
              {Object.entries(LANGUAGE_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <button type="submit" className="btn">Save</button>
        </ActionForm>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="section-title">Your translation</h2>
        <XmlForm createUpload={createTranslationUpload} action={sendTranslation}>
          <label className="block">
            <span className="text-sm font-bold">Based on the English version</span>
            <select key={current.id} name="version_id" defaultValue={current.id} className="field mt-1">
              {versions.map((v) => <option key={v.id} value={v.id}>{v.number}</option>)}
            </select>
          </label>
        </XmlForm>
        <h3 className="pt-2 font-bold">Files sent</h3>
        <FileList files={files} path="/translate/files" />
      </section>
    </div>
  );
}
