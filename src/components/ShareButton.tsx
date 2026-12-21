"use client";

import { useEffect, useState } from "react";

// Opens the device's share menu, or copies the link when there isn't one.
export function ShareButton({ title, url }: Readonly<{ title: string; url: string }>) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  const share = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        // The reader closed the menu: nothing to do.
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div>
      <button type="button" onClick={share} className="btn">
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8" />
        </svg>
        <span aria-live="polite">{status === "copied" ? "Link copied!" : "Share"}</span>
      </button>
      {status === "failed" && <p role="alert" className="mt-2 text-sm">Copy this link: <span className="break-all">{url}</span></p>}
    </div>
  );
}
