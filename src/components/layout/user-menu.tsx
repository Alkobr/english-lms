"use client";

import { useLocale, useTranslations } from "next-intl";
import { ChevronsUpDown, LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { signOut } from "@/server/auth/actions";

export type AccountInfo = { name: string; email: string; role: "owner" | "admin" | "teacher" };

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

/** The signed-in account at the foot of the sidebar: who you are, your role, and sign out. */
export function UserMenu({ account }: { account: AccountInfo }) {
  const t = useTranslations("user");
  const locale = useLocale();
  const { isMobile } = useSidebar();
  const side = isMobile ? "top" : locale === "ar" ? "left" : "right";

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" aria-label={t("menu")} tooltip={account.name} className="data-[state=open]:bg-sidebar-accent">
              <Avatar className="size-8 rounded-md">
                <AvatarFallback className="rounded-full bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
                  {initials(account.name)}
                </AvatarFallback>
              </Avatar>
              <span className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className="truncate text-sm font-medium text-foreground" dir="auto">
                  {account.name}
                </span>
                <span className="truncate text-xs text-sidebar-foreground/75">{t(`roles.${account.role}`)}</span>
              </span>
              <ChevronsUpDown className="ms-auto size-4 text-sidebar-foreground/60" aria-hidden />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side={side} align="end" sideOffset={8} className="w-60">
            <DropdownMenuLabel className="flex flex-col gap-0.5">
              <span className="truncate text-sm font-medium" dir="auto">
                {account.name}
              </span>
              <span className="truncate text-xs font-normal text-muted-foreground" dir="ltr">
                {account.email}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <form action={signOut}>
              <DropdownMenuItem asChild>
                <button type="submit" className="w-full">
                  <LogOut className="rtl:rotate-180" aria-hidden />
                  {t("signOut")}
                </button>
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
