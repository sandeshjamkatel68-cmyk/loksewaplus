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
  Newspaper,
  Mail,
  FileText,
  Flag,
  Library,
  Map,
  Stethoscope,
} from "lucide-react";

export type AdminNavItem = { href: string; label: string; labelNe: string; icon: LucideIcon };

export const adminNav: AdminNavItem[] = [
  { href: "/admin", label: "Dashboard", labelNe: "ड्यासबोर्ड", icon: LayoutDashboard },
  { href: "/admin/questions", label: "Questions", labelNe: "प्रश्नहरू", icon: BookOpen },
  { href: "/admin/sets", label: "Sets", labelNe: "सेटहरू", icon: Layers },
  { href: "/admin/notices", label: "Notices", labelNe: "सूचनाहरू", icon: Megaphone },
  { href: "/admin/current-affairs", label: "Current Affairs", labelNe: "समसामयिक", icon: Newspaper },
  { href: "/admin/gorkhapatra", label: "Gorkhapatra", labelNe: "गोरखापत्र", icon: FileText },
  { href: "/admin/study-materials", label: "Study Materials", labelNe: "अध्ययन सामग्री", icon: Library },
  { href: "/admin/nepal-facts", label: "Nepal Facts", labelNe: "नेपाल तथ्यहरू", icon: Map },
  { href: "/admin/evaluation", label: "Evaluation", labelNe: "मूल्याङ्कन", icon: ClipboardCheck },
  { href: "/admin/taxonomy", label: "Taxonomy", labelNe: "पाठ्यक्रम संरचना", icon: FolderTree },
  { href: "/admin/content-health", label: "Content Health", labelNe: "सामग्री स्वास्थ्य", icon: Stethoscope },
  { href: "/admin/rooms", label: "Live", labelNe: "प्रत्यक्ष", icon: Radio },
  { href: "/admin/users", label: "Users", labelNe: "प्रयोगकर्ताहरू", icon: Users },
  { href: "/admin/question-reports", label: "Question Reports", labelNe: "प्रश्न रिपोर्टहरू", icon: Flag },
  { href: "/admin/contact", label: "Contact Messages", labelNe: "सम्पर्क सन्देशहरू", icon: Mail },
  { href: "/admin/audit", label: "Audit Logs", labelNe: "लेखा परीक्षण लग", icon: ScrollText },
  { href: "/admin/settings", label: "Settings", labelNe: "सेटिङहरू", icon: Settings },
];
