// Hidden field with the one-time token of an email link.
export async function TokenField({ searchParams }: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const { token_hash } = await searchParams;
  return <input type="hidden" name="token_hash" value={typeof token_hash === "string" ? token_hash : ""} />;
}
