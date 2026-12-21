import { getTranslations } from "next-intl/server";
import { ConfirmHandler } from "@/features/auth/confirm-handler";

export default async function ConfirmPage() {
  const t = await getTranslations("auth");
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 px-4">
      <ConfirmHandler confirmingText={t("confirming")} expiredText={t("errors.linkExpired")} backText={t("backToSignIn")} />
    </main>
  );
}
