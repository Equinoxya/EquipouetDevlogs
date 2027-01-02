import { Agreement } from "@/components/Agreement";
import { leaveBeta } from "../actions";

export default function BetaAgreementPage() {
  return <Agreement space="beta" signOut={leaveBeta} />;
}
