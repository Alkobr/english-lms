import type { Metadata } from "next";
import { Markazi_Text, Public_Sans, Vazirmatn } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { DirectionProvider } from "@/components/layout/direction-provider";
import { Toaster } from "@/components/ui/sonner";
import { directionOf, isLocale, defaultLocale } from "@/i18n/config";
import "./globals.css";

// Body: Vazirmatn for Arabic, Public Sans for Latin. Titles: Markazi Text (Arabic and Latin in one family).
const vazir = Vazirmatn({ subsets: ["arabic", "latin"], weight: ["400", "500", "600"], variable: "--font-body-ar", display: "swap" });
const publicSans = Public_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body-en", display: "swap" });
const markazi = Markazi_Text({ subsets: ["arabic", "latin"], weight: ["500", "600"], variable: "--font-title", display: "swap" });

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
    <html lang={locale} dir={directionOf(locale)} className={`${vazir.variable} ${publicSans.variable} ${markazi.variable}`}>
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
