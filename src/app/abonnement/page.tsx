import Link from "next/link";
import { Suspense } from "react";

const messages: Record<string, string> = {
  confirme: "C'est confirmé ! Tu recevras les prochains gros posts par mail.",
  desabonne: "Tu es désabonné·e. À bientôt peut-être !",
  invalide: "Ce lien n'est pas valide ou a déjà été utilisé.",
};

export default function AbonnementPage({ searchParams }: PageProps<"/abonnement">) {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Abonnement</h1>
      <Suspense>
        <Statut searchParams={searchParams} />
      </Suspense>
      <Link href="/devlog" className="text-accent underline">Retour au devlog</Link>
    </div>
  );
}

async function Statut({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { statut } = await searchParams;
  return <p>{messages[String(statut)] ?? messages.invalide}</p>;
}
