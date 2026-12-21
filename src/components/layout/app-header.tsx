"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { QuickSearch } from "@/features/search/quick-search";
import { LanguageSwitcher } from "./language-switcher";
import { findNavItem } from "./nav-items";
import { UserMenu } from "./user-menu";

export function AppHeader({ name, email }: { name: string; email: string }) {
  const pathname = usePathname();
  const t = useTranslations();
  const current = findNavItem(pathname);
  const isHome = current?.key === "dashboard";

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <SidebarTrigger className="-ms-1" aria-label={t("nav.toggleSidebar")} />
      <Separator orientation="vertical" className="me-1 data-[orientation=vertical]:h-4" />
      <Breadcrumb aria-label={t("header.breadcrumb")}>
        <BreadcrumbList>
          {!isHome && (
            <>
              <BreadcrumbItem className="hidden sm:inline-flex">
                <BreadcrumbLink asChild>
                  <Link href="/dashboard">{t("header.home")}</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden sm:inline-flex" />
            </>
          )}
          {current && (
            <BreadcrumbItem>
              <BreadcrumbPage>{t(`nav.${current.key}`)}</BreadcrumbPage>
            </BreadcrumbItem>
          )}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ms-auto flex items-center gap-2">
        <QuickSearch />
        <LanguageSwitcher />
        <UserMenu name={name} email={email} />
      </div>
    </header>
  );
}
