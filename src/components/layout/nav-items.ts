import {
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  LayoutDashboard,
  Repeat,
  Settings,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type NavKey =
  | "dashboard"
  | "students"
  | "assessments"
  | "learningPlans"
  | "courses"
  | "sessions"
  | "subscriptions"
  | "payments"
  | "reports"
  | "settings";

export type NavItem = { key: NavKey; href: string; icon: LucideIcon };
export type NavGroup = { key: "main" | "teaching" | "finance" | "system"; items: NavItem[] };

/** The 10-item navigation approved in the Phase 1 plan (section 1.5). */
export const navGroups: NavGroup[] = [
  {
    key: "main",
    items: [
      { key: "dashboard", href: "/dashboard", icon: LayoutDashboard },
      { key: "students", href: "/students", icon: Users },
    ],
  },
  {
    key: "teaching",
    items: [
      { key: "assessments", href: "/assessments", icon: ClipboardCheck },
      { key: "learningPlans", href: "/learning-plans", icon: BookOpenCheck },
      { key: "courses", href: "/courses", icon: UsersRound },
      { key: "sessions", href: "/sessions", icon: CalendarDays },
    ],
  },
  {
    key: "finance",
    items: [
      { key: "subscriptions", href: "/subscriptions", icon: Repeat },
      { key: "payments", href: "/payments", icon: CreditCard },
      { key: "reports", href: "/reports", icon: BarChart3 },
    ],
  },
  {
    key: "system",
    items: [{ key: "settings", href: "/settings", icon: Settings }],
  },
];

export const navItems: NavItem[] = navGroups.flatMap((g) => g.items);

export function findNavItem(pathname: string): NavItem | undefined {
  return navItems.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}
