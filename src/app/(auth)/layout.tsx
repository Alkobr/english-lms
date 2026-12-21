import { getTranslations } from "next-intl/server";
import { BrandMark } from "@/components/layout/brand-mark";
import { CefrLadder } from "@/components/layout/cefr-ladder";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { HashForwarder } from "@/features/auth/hash-forwarder";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations();
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <HashForwarder />
      <div className="flex min-h-svh flex-col bg-background">
        <div className="flex items-center justify-between p-5 sm:p-8">
          <span className="flex items-center gap-2.5">
            <BrandMark onLight />
            <span className="font-display text-base font-semibold">{t("app.name")}</span>
          </span>
          <LanguageSwitcher variant="outline" />
        </div>
        <main className="flex flex-1 items-center px-5 pb-16 sm:px-8">
          <div className="mx-auto w-full max-w-sm">{children}</div>
        </main>
      </div>
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-12 text-white lg:flex">
        <div className="max-w-md space-y-3">
          <p className="font-display text-3xl leading-tight font-semibold">{t("auth.panelTitle")}</p>
          <p className="text-base text-white/70">{t("auth.panelBody")}</p>
        </div>
        <CefrLadder />
      </aside>
    </div>
  );
}
