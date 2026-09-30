import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  Radio,
  Users,
  Settings,
  ClipboardCheck,
  FolderTree,
  ScrollText,
  Megaphone,
  Mail,
  Flag,
  Library,
  Map,
  Stethoscope,
  MessageCircleQuestion,
  BarChart3,
  Video,
} from "lucide-react";

export type AdminNavItem = { href: string; label: string; icon: LucideIcon };

export const adminNav: AdminNavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/questions", label: "Questions", icon: BookOpen },
  { href: "/admin/sets", label: "Sets", icon: Layers },
  { href: "/admin/notices", label: "Notices", icon: Megaphone },
  { href: "/admin/study-materials", label: "Study Materials", icon: Library },
  { href: "/admin/nepal-facts", label: "Nepal Facts", icon: Map },
  { href: "/admin/evaluation", label: "Evaluation", icon: ClipboardCheck },
  { href: "/admin/taxonomy", label: "Taxonomy", icon: FolderTree },
  { href: "/admin/content-health", label: "Content Health", icon: Stethoscope },
  { href: "/admin/rooms", label: "Live", icon: Radio },
  { href: "/admin/live-classes", label: "Live Classes", icon: Video },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/question-reports", label: "Question Reports", icon: Flag },
  { href: "/admin/community", label: "Ask & Answer", icon: MessageCircleQuestion },
  { href: "/admin/contact", label: "Contact Messages", icon: Mail },
  { href: "/admin/audit", label: "Audit Logs", icon: ScrollText },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];
