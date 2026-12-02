"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { slugify } from "@/lib/slugify";

export const IMAGES_BUCKET = "images";
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

// Uploads an image to Supabase Storage and returns its public URL.
export function ImageUpload({ label, onUploaded }: { label: string; onUploaded: (url: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");

  async function upload(file: File) {
    const ext = TYPES[file.type];
    if (!ext) return setStatus("Only JPG, PNG, WebP or GIF.");
    if (file.size > MAX_BYTES) return setStatus("Image too large (max 5 MB).");

    setStatus("Uploading…");
    const name = slugify(file.name.replace(/\.[^.]+$/, "")) || "image";
    const path = `posts/${Date.now()}-${name}.${ext}`;
    const supabase = createClient();
    const { error } = await supabase.storage
      .from(IMAGES_BUCKET)
      .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (error) return setStatus(`Upload failed: ${error.message}`);

    const { data } = supabase.storage.from(IMAGES_BUCKET).getPublicUrl(path);
    onUploaded(data.publicUrl);
    setStatus("Uploaded.");
  }

  return (
    <span className="inline-flex items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        accept={Object.keys(TYPES).join(",")}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void upload(file);
        }}
      />
      <button type="button" className="btn" onClick={() => inputRef.current?.click()}>
        {label}
      </button>
      {status && <span className="text-sm text-muted">{status}</span>}
    </span>
  );
}
