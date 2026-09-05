import type { LucideIcon } from "lucide-react";
import {
  Home,
  ClipboardList,
  Radio,
  BarChart3,
  User,
  AlertTriangle,
  Users,
  LineChart,
  Settings,
  Bookmark,
  Library,
  Map,
  FileStack,
  Newspaper,
} from "lucide-react";

export type NavItem = {
  href: string;
  labelKey: string;
  labelEn: string;
  icon: LucideIcon;
};

export const primaryNav: NavItem[] = [
  { href: "/app/dashboard", labelKey: "nav.home", labelEn: "Home", icon: Home },
  { href: "/app/exams", labelKey: "nav.exams", labelEn: "Exams", icon: ClipboardList },
  { href: "/app/study-materials", labelKey: "nav.studyMaterials", labelEn: "Study", icon: Library },
  { href: "/app/leaderboard", labelKey: "nav.rank", labelEn: "Rank", icon: BarChart3 },
  { href: "/app/settings", labelKey: "nav.profile", labelEn: "Profile", icon: User },
];

export const secondaryNav: NavItem[] = [
  { href: "/app/exams/gorkhapatra-mcq-2083", labelKey: "nav.gorkhapatraMcq", labelEn: "Gorkhapatra MCQ", icon: Newspaper },
  { href: "/app/rooms", labelKey: "nav.rooms", labelEn: "Rooms", icon: Radio },
  { href: "/app/nepal-map", labelKey: "nav.nepalMap", labelEn: "Nepal Map", icon: Map },
  { href: "/app/past-papers", labelKey: "nav.pastPapers", labelEn: "Past Papers", icon: FileStack },
  { href: "/app/mistakes", labelKey: "nav.mistakes", labelEn: "Mistakes", icon: AlertTriangle },
  { href: "/app/bookmarks", labelKey: "nav.bookmarks", labelEn: "Bookmarks", icon: Bookmark },
  { href: "/app/groups", labelKey: "nav.groups", labelEn: "Groups", icon: Users },
  { href: "/app/progress", labelKey: "nav.progress", labelEn: "Progress", icon: LineChart },
  { href: "/app/settings", labelKey: "nav.settings", labelEn: "Settings", icon: Settings },
];
