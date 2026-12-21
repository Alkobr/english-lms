"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { BrandMark } from "./brand-mark";
import { navGroups } from "./nav-items";
import { UserMenu, type AccountInfo } from "./user-menu";

export function AppSidebar({ account }: { account: AccountInfo }) {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("nav");
  const tApp = useTranslations("app");

  return (
    <Sidebar side={locale === "ar" ? "right" : "left"} collapsible="icon" aria-label={t("main")}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/dashboard">
                <BrandMark />
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate font-display text-lg leading-none font-semibold text-white">{tApp("name")}</span>
                  <span className="truncate text-xs text-sidebar-foreground/70">{tApp("tagline")}</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {navGroups.map((group) => (
          <SidebarGroup key={group.key}>
            {group.key !== "main" && <SidebarGroupLabel>{t(group.key)}</SidebarGroupLabel>}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const label = t(item.key);
                  return (
                    <SidebarMenuItem key={item.key}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={label}
                        className="relative text-sidebar-foreground before:absolute before:inset-y-2 before:start-0 before:w-[3px] before:rounded-e-full before:bg-sidebar-primary before:opacity-0 before:transition-opacity data-[active=true]:text-white data-[active=true]:before:opacity-100 group-data-[collapsible=icon]:before:hidden"
                      >
                        <Link href={item.href} aria-current={active ? "page" : undefined}>
                          <item.icon aria-hidden />
                          <span>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <UserMenu account={account} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
