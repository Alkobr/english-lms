"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setPassword, type AuthFormState } from "@/server/auth/actions";
import { FormMessage } from "./auth-card";

const initial: AuthFormState = { status: "idle" };

export function SetPasswordForm() {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState(setPassword, initial);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.status === "error" && state.messageKey && (
        <FormMessage tone="error">{t(`errors.${state.messageKey}`)}</FormMessage>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="password">{t("newPassword")}</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" dir="ltr" minLength={10} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirm">{t("confirmPassword")}</Label>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" dir="ltr" minLength={10} required />
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? t("saving") : t("savePassword")}
      </Button>
    </form>
  );
}
