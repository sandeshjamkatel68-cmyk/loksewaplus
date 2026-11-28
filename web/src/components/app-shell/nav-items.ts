import type { LucideIcon } from "lucide-react";
import {
  Home,
  BarChart3,
  User,
  AlertTriangle,
  LineChart,
  Settings,
  Bookmark,
  Library,
  Map,
  Newspaper,
  ScrollText,
  Keyboard,
  MessageCircleQuestion,
  Video,
  Radio,
} from "lucide-react";

export type NavItem = {
  href: string;
  labelKey: string;
  labelEn: string;
  icon: LucideIcon;
};

export const primaryNav: NavItem[] = [
  { href: "/app/dashboard", labelKey: "nav.home", labelEn: "Home", icon: Home },
  { href: "/app/study-materials", labelKey: "nav.studyMaterials", labelEn: "Study", icon: Library },
  { href: "/app/leaderboard", labelKey: "nav.rank", labelEn: "Rank", icon: BarChart3 },
  { href: "/app/rooms", labelKey: "nav.rooms", labelEn: "Live Contests", icon: Radio },
  { href: "/app/live-classes", labelKey: "nav.liveClasses", labelEn: "Live Classes", icon: Video },
  { href: "/app/settings", labelKey: "nav.profile", labelEn: "Profile", icon: User },
];

export const secondaryNav: NavItem[] = [
  { href: "/app/live-classes", labelKey: "nav.liveClasses", labelEn: "Live Classes", icon: Video },
  { href: "/app/syllabus", labelKey: "nav.syllabus", labelEn: "Syllabus", icon: ScrollText },
  { href: "/app/typing", labelKey: "nav.typing", labelEn: "Typing test", icon: Keyboard },
  { href: "/app/community", labelKey: "nav.community", labelEn: "Ask Question", icon: MessageCircleQuestion },
  { href: "/app/gorkhapatra-mcq-2083", labelKey: "nav.gorkhapatraMcq", labelEn: "Gorkhapatra MCQ", icon: Newspaper },
  { href: "/app/nepal-map", labelKey: "nav.nepalMap", labelEn: "Nepal Map", icon: Map },
  { href: "/app/mistakes", labelKey: "nav.mistakes", labelEn: "Mistakes", icon: AlertTriangle },
  { href: "/app/bookmarks", labelKey: "nav.bookmarks", labelEn: "Bookmarks", icon: Bookmark },
  { href: "/app/progress", labelKey: "nav.progress", labelEn: "Progress", icon: LineChart },
  { href: "/app/settings", labelKey: "nav.settings", labelEn: "Settings", icon: Settings },
];
