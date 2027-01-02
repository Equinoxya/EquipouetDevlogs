import { formatDate } from "@/lib/posts";
import type { TranslationFile } from "@/lib/translate";

export function FileList({ files, path }: Readonly<{ files: TranslationFile[]; path: "/translate/files" | "/equipouet/files" }>) {
  if (!files.length) return <p className="text-muted">No files yet.</p>;
  return (
    <ul className="divide-y divide-border">
      {files.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center gap-3 py-3">
          <span className="flex-1">
            {formatDate(f.created_at)} <span className="text-muted">· English {f.version} · {f.pseudo}</span>
          </span>
          <a href={`${path}/translation/${f.id}`} className="btn !px-4 !py-1.5 text-sm">Download</a>
        </li>
      ))}
    </ul>
  );
}
