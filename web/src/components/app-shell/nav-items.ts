import type { LucideIcon } from "lucide-react";
import {
  Home,
  BarChart3,
  Compass,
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

// Exactly 4 tabs on purpose - this is the mobile bottom nav as well as
// (via desktop-sidebar.tsx) the top of the desktop sidebar. Profile
// isn't here: the top bar already has an avatar/profile entry point on
// every screen size, so repeating it in the bottom nav was dead weight.
// Rank isn't here either - it's a scrollable "Top this week" card on
// the dashboard now instead of a persistent tab (see secondaryNav for
// where it still lives on desktop).
export const primaryNav: NavItem[] = [
  { href: "/app/dashboard", labelKey: "nav.home", labelEn: "Home", icon: Home },
  { href: "/app/categories", labelKey: "nav.explore", labelEn: "Explore", icon: Compass },
  { href: "/app/rooms", labelKey: "nav.rooms", labelEn: "Live Contests", icon: Radio },
  { href: "/app/live-classes", labelKey: "nav.liveClasses", labelEn: "Live Classes", icon: Video },
];

// Desktop sidebar only (primaryNav + secondaryNav) - everything that
// used to have its own mobile tab, plus the rest of the "more" links,
// now lives here for desktop and as dashboard tiles for mobile.
export const secondaryNav: NavItem[] = [
  { href: "/app/leaderboard", labelKey: "nav.rank", labelEn: "Rank", icon: BarChart3 },
  { href: "/app/study-materials", labelKey: "nav.studyMaterials", labelEn: "Study Materials", icon: Library },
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
