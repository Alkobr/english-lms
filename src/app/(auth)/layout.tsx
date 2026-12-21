import { getTranslations } from "next-intl/server";
import { GraduationCap } from "lucide-react";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { HashForwarder } from "@/features/auth/hash-forwarder";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("app");
  return (
    <div className="flex min-h-svh flex-col bg-muted/40">
      <HashForwarder />
      <div className="flex justify-end p-4">
        <LanguageSwitcher variant="outline" />
      </div>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex items-center justify-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <GraduationCap className="size-5" aria-hidden />
            </span>
            <span className="text-base font-semibold">{t("name")}</span>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
