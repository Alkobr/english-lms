import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { AuthCard } from "@/features/auth/auth-card";
import { signOut } from "@/server/auth/actions";
import { getSessionState } from "@/server/auth/session";

export default async function NoAccessPage() {
  const state = await getSessionState();
  if (state.kind === "signed_out") redirect("/login");
  if (state.kind === "staff") redirect("/dashboard");
  const t = await getTranslations();
  return (
    <AuthCard title={t("auth.noAccessTitle")}>
      <p className="text-sm text-muted-foreground">
        {t("auth.noAccessBody", { email: state.email })}
      </p>
      <form action={signOut} className="mt-5">
        <Button type="submit" variant="outline" className="w-full">
          {t("user.signOut")}
        </Button>
      </form>
    </AuthCard>
  );
}
