import { AGREEMENTS, type Agreed, type Space } from "@/lib/agreements";
import { formatDate } from "@/lib/posts";

// Tells the admin whether someone accepted the current agreement.
export function AgreementStatus({ space, member }: Readonly<{ space: Space; member: Agreed }>) {
  const accepted = member.agreed_at && member.agreement_version === AGREEMENTS[space].version;
  return (
    <p className={`text-sm ${accepted ? "text-muted" : "font-semibold text-[var(--gold-bright)]"}`}>
      {accepted ? `Agreement accepted · ${formatDate(member.agreed_at!)}` : "Agreement not accepted"}
    </p>
  );
}
