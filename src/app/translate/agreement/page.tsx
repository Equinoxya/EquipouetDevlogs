import { Agreement } from "@/components/Agreement";
import { leaveTranslate } from "../actions";

export default function TranslateAgreementPage() {
  return <Agreement space="translate" signOut={leaveTranslate} />;
}
