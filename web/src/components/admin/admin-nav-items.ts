import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  BookOpen,
  Radio,
  Users,
  Settings,
  ClipboardCheck,
  FolderTree,
  ScrollText,
} from "lucide-react";

export type AdminNavItem = { href: string; label: string; icon: LucideIcon };

export const adminNav: AdminNavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/questions", label: "Questions", icon: BookOpen },
  { href: "/admin/evaluation", label: "Evaluation", icon: ClipboardCheck },
  { href: "/admin/taxonomy", label: "Taxonomy", icon: FolderTree },
  { href: "/admin/rooms", label: "Live", icon: Radio },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/audit", label: "Audit Logs", icon: ScrollText },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];
