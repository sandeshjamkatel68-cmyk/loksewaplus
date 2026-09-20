import {
  Briefcase,
  Building2,
  Calculator,
  FlaskConical,
  Globe,
  Handshake,
  Landmark,
  Languages,
  Scale,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

// One distinctive icon + tint per chapter, keyed by the chapter's
// static slug (lib/pretest-syllabus.ts). Real photography isn't
// something available to source/generate here, and icons are the
// faster, crisper, more maintainable choice anyway — no image
// download, renders instantly at any size, and reuses the same
// brand tokens already used everywhere else in the app instead of
// introducing off-palette colors.
export const CHAPTER_ICONS: Record<string, { icon: LucideIcon; tint: string }> = {
  "geography-population-environment": { icon: Globe, tint: "bg-secondary/10 text-secondary-fg" },
  "history-culture-social-system": { icon: Landmark, tint: "bg-flag/10 text-flag-fg" },
  "nepal-s-economic-development": { icon: TrendingUp, tint: "bg-correct/10 text-correct-fg" },
  "constitution-governance-system": { icon: Scale, tint: "bg-secondary/10 text-secondary-fg" },
  "international-relations-international-organizations": { icon: Handshake, tint: "bg-flag/10 text-flag-fg" },
  "science-technology-public-health-current-affairs": { icon: FlaskConical, tint: "bg-correct/10 text-correct-fg" },
  "office-public-administration": { icon: Building2, tint: "bg-secondary/10 text-secondary-fg" },
  "public-enterprise-knowledge": { icon: Briefcase, tint: "bg-flag/10 text-flag-fg" },
  "applied-mathematics": { icon: Calculator, tint: "bg-correct/10 text-correct-fg" },
  "language-competency-test-english-nepali": { icon: Languages, tint: "bg-secondary/10 text-secondary-fg" },
};
