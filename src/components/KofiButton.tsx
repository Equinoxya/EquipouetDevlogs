export function KofiButton({ className = "" }: { className?: string }) {
  const id = process.env.NEXT_PUBLIC_KOFI_ID;
  if (!id) return null;
  return (
    <p className={className}>
      If you like what I make, you can{" "}
      <a href={`https://ko-fi.com/${id}`} target="_blank" rel="noreferrer">buy me a coffee on Ko-fi</a>.
    </p>
  );
}
