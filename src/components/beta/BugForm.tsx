"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { createScreenshotUpload, reportBug } from "@/app/beta/actions";
import { SCREENSHOT_BUCKET, SCREENSHOT_MAX_BYTES, SCREENSHOT_TYPES, SEVERITIES } from "@/lib/beta-labels";
import { createClient } from "@/lib/supabase/browser";

type Props = Readonly<{
  scenes: { id: string; title: string }[];
  // Newest first.
  versions: { id: string; number: string }[];
  sceneId?: string;
}>;

export function BugForm({ scenes, versions, sceneId = "" }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [uploadFailed, setUploadFailed] = useState(false);
  // Same id until the bug is saved, so that sending twice creates one bug only.
  const bugId = useRef<string | null>(null);

  // Uploads straight to storage: Vercel limits the size of requests to the server.
  async function uploadScreenshot(file: File) {
    try {
      const upload = await createScreenshotUpload(file.type);
      if (!upload) return null;
      const { error } = await createClient()
        .storage.from(SCREENSHOT_BUCKET)
        .uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type });
      return error ? null : upload.path;
    } catch (error) {
      unstable_rethrow(error); // access removed: back to the sign-in page
      return null;
    }
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    const formData = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
    const file = formData.get("screenshot");
    formData.delete("screenshot");
    bugId.current ??= crypto.randomUUID();
    formData.set("id", bugId.current);
    setMessage("");
    setUploadFailed(false);

    startTransition(async () => {
      if (file instanceof File && file.size > 0 && formData.get("intent") !== "without-screenshot") {
        if (!SCREENSHOT_TYPES[file.type]) return setMessage("The screenshot must be a JPEG, PNG or WebP image.");
        if (file.size > SCREENSHOT_MAX_BYTES) return setMessage("The screenshot is too large (5 MB max).");
        const path = await uploadScreenshot(file);
        if (!path) {
          setUploadFailed(true);
          return setMessage("The screenshot couldn't be uploaded, so the bug was not sent. Try again, or send it without the screenshot.");
        }
        formData.set("screenshot_path", path);
      }
      try {
        const result = await reportBug(formData);
        if (!result.ok) return setMessage(result.message ?? "");
        // The page can be kept in memory: start from an empty form next time.
        bugId.current = null;
        form.reset();
        router.push("/beta/bugs");
      } catch (error) {
        unstable_rethrow(error);
        setMessage("The bug couldn't be sent. Check your connection and try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <label className="block">
        <span className="text-sm font-bold">Title</span>
        <input name="title" required maxLength={100} className="field mt-1" />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="text-sm font-bold">Scene</span>
          <select name="scene_id" defaultValue={sceneId} className="field mt-1">
            <option value="">Other</option>
            {scenes.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-bold">Severity</span>
          <select name="severity" required defaultValue="" className="field mt-1">
            <option value="" disabled>Choose…</option>
            {Object.entries(SEVERITIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-bold">Version</span>
          <select name="version_id" defaultValue={versions[0].id} className="field mt-1">
            {versions.map((v) => <option key={v.id} value={v.id}>{v.number}</option>)}
          </select>
        </label>
      </div>
      <label className="block">
        <span className="text-sm font-bold">What happened?</span>
        <textarea name="description" required maxLength={4000} rows={7} className="field mt-1" />
      </label>
      <label className="block">
        <span className="text-sm font-bold">Screenshot (optional)</span>
        <input name="screenshot" type="file" accept={Object.keys(SCREENSHOT_TYPES).join(",")} className="field mt-1" />
        <span className="text-xs text-muted">JPEG, PNG or WebP, 5 MB max. The other testers will see it.</span>
      </label>
      {message && <p role="alert" className="text-sm font-semibold text-red-400">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "Sending…" : "Send the bug"}</button>
        {uploadFailed && (
          <button type="submit" name="intent" value="without-screenshot" disabled={pending} className="btn">
            Send without screenshot
          </button>
        )}
      </div>
    </form>
  );
}
