import type { Metadata } from "next";
import { Rubik } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { DirectionProvider } from "@/components/layout/direction-provider";
import { Toaster } from "@/components/ui/sonner";
import { directionOf, isLocale, defaultLocale } from "@/i18n/config";
import "./globals.css";

// One family for Arabic and Latin, titles and body: Rubik (rounded, friendly, very readable in Arabic).
const rubik = Rubik({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("app");
  return {
    title: { default: t("name"), template: `%s · ${t("name")}` },
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const raw = await getLocale();
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <html lang={locale} dir={directionOf(locale)} className={rubik.variable}>
      <body className="min-h-svh">
        <NextIntlClientProvider>
          <DirectionProvider dir={directionOf(locale)}>
            {children}
            <Toaster dir={directionOf(locale)} position={locale === "ar" ? "bottom-left" : "bottom-right"} />
          </DirectionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
