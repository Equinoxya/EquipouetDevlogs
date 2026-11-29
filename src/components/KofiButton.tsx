export function kofiUrl() {
  const id = process.env.NEXT_PUBLIC_KOFI_ID;
  return id ? `https://ko-fi.com/${id}` : null;
}

export function CupIcon() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6V8Z" />
      <path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17" />
      <path d="M8 2.5v2M12 2.5v2" />
    </svg>
  );
}

export function KofiButton({ className = "", label = "Support me on Ko-fi" }: { className?: string; label?: string }) {
  const href = kofiUrl();
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" className={`btn btn-primary ${className}`}>
      <CupIcon />
      {label}
    </a>
  );
}
