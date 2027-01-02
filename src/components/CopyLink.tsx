"use client";

import { useState } from "react";

export function CopyLink({ url }: Readonly<{ url: string }>) {
  const [label, setLabel] = useState("Copy");
  return (
    <div className="flex gap-2">
      <input readOnly value={url} aria-label="Link" onFocus={(e) => e.target.select()} className="field min-w-0 flex-1" />
      <button
        type="button"
        className="btn shrink-0"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setLabel("Copied");
          } catch {
            setLabel("Select the link to copy it");
          }
        }}
      >
        {label}
      </button>
    </div>
  );
}
