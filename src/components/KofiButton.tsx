export function KofiButton({ className = "" }: { className?: string }) {
  const id = process.env.NEXT_PUBLIC_KOFI_ID;
  if (!id) return null;
  return (
    <a
      href={`https://ko-fi.com/${id}`}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-2 rounded-full bg-[#ff5e5b] px-5 py-2.5 font-semibold text-white hover:opacity-90 ${className}`}
    >
      ☕ Me soutenir sur Ko-fi
    </a>
  );
}
