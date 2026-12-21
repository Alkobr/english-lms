import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/features/auth/auth-card";
import { SetPasswordForm } from "@/features/auth/set-password-form";
import { getSessionState } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("setPasswordTitle") };
}

export default async function SetPasswordPage() {
  const state = await getSessionState();
  if (state.kind === "signed_out") redirect("/login");
  const t = await getTranslations("auth");
  return (
    <AuthCard title={t("setPasswordTitle")} subtitle={t("setPasswordSubtitle")}>
      <SetPasswordForm />
    </AuthCard>
  );
}
