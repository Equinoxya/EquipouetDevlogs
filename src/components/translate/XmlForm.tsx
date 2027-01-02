"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef } from "react";
import { ActionForm } from "@/components/ActionForm";
import type { FormState } from "@/lib/form";
import { createClient } from "@/lib/supabase/browser";
import { TRANSLATIONS_BUCKET, XML_MAX_BYTES, XML_TYPE } from "@/lib/translate-labels";

type Props = Readonly<{
  // Gives the one-time permission to upload.
  createUpload: () => Promise<{ path: string; token: string } | null>;
  // Saves the form once the file is uploaded (file_path and id are added to it).
  action: (formData: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
}>;

async function checkXml(file: FormDataEntryValue | null): Promise<string | null> {
  if (!(file instanceof File) || !file.name) return "Please choose a file.";
  if (!file.size) return "This file is empty.";
  if (file.size > XML_MAX_BYTES) return "This file is too large (10 MB max).";
  const xml = new DOMParser().parseFromString(await file.text(), XML_TYPE);
  return xml.querySelector("parsererror") ? "This file isn't readable XML. Check that it is complete and saved in UTF-8." : null;
}

// Form with one XML file, checked in the browser then uploaded straight to storage
// (Vercel limits the size of requests to the server).
export function XmlForm({ createUpload, action, children, className }: Props) {
  // Same id until the form is saved, so that sending twice saves one file only.
  const id = useRef<string | null>(null);

  async function submit(formData: FormData): Promise<FormState> {
    const file = formData.get("file");
    formData.delete("file");
    const problem = await checkXml(file);
    if (problem) return { message: problem };

    let path: string | null = null;
    try {
      const upload = await createUpload();
      if (upload) {
        // Some systems give XML files another type, or none.
        const xml = new File([file as File], "file.xml", { type: XML_TYPE });
        const { error } = await createClient()
          .storage.from(TRANSLATIONS_BUCKET)
          .uploadToSignedUrl(upload.path, upload.token, xml, { contentType: XML_TYPE });
        if (!error) path = upload.path;
      }
    } catch (error) {
      unstable_rethrow(error); // access removed: back to the sign-in page
    }
    if (!path) return { message: "The file couldn't be uploaded, nothing was saved. Please try again." };

    id.current ??= crypto.randomUUID();
    formData.set("id", id.current);
    formData.set("file_path", path);
    const result = await action(formData);
    if (result.ok) id.current = null;
    return result;
  }

  return (
    <ActionForm action={submit} reset className={className}>
      {children}
      <label className="block">
        <span className="text-sm font-bold">XML file</span>
        <input name="file" type="file" required accept=".xml,text/xml,application/xml" className="field mt-1" />
        <span className="text-xs text-muted">10 MB max.</span>
      </label>
      <button type="submit" className="btn btn-primary">Send the file</button>
    </ActionForm>
  );
}
