import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { SyncHeartbeat } from "@/features/calendar-sync/sync-heartbeat";
import { requireStaff } from "@/server/auth/session";
import { calendarConfigured } from "@/server/google/sync";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const sidebarOpen = (await cookies()).get("sidebar_state")?.value !== "false";
  const t = await getTranslations("common");

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:shadow"
      >
        {t("skipToContent")}
      </a>
      {calendarConfigured() && <SyncHeartbeat />}
      <AppSidebar account={{ name: staff.fullName, email: staff.email, role: staff.role }} />
      <SidebarInset>
        <AppHeader />
        <main id="main" className="w-full max-w-[1440px] flex-1 px-4 pt-6 pb-16 sm:px-6 lg:px-8 lg:pt-8">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
