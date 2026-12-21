"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset, type AuthFormState } from "@/server/auth/actions";
import { FormMessage } from "./auth-card";

const initial: AuthFormState = { status: "idle" };

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState(requestPasswordReset, initial);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.status === "sent" && <FormMessage tone="success">{t("linkSent")}</FormMessage>}
      {state.status === "error" && state.messageKey && (
        <FormMessage tone="error">{t(`errors.${state.messageKey}`)}</FormMessage>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="email">{t("email")}</Label>
        <Input id="email" name="email" type="email" autoComplete="email" dir="ltr" required />
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? t("sending") : t("sendLink")}
      </Button>
      <p className="text-center text-sm">
        <Link href="/login" className="text-primary underline-offset-4 hover:underline">
          {t("backToSignIn")}
        </Link>
      </p>
    </form>
  );
}
