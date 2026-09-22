import pscIndex from "./psc-syllabus-index.json";

// Featured syllabi are the official Lok Sewa Aayog PDFs, rendered page by
// page under /public/syllabus/<slug>/NN.webp with the merged PDF alongside
// (public/syllabus/<slug>.pdf) so they read the same on every device.
export type FeaturedSyllabus = {
  slug: string;
  nameEn: string;
  nameNe: string;
  blurb: string;
  pages: number;
  practiceHref: string;
  hasSummary?: boolean;
  hasTyping?: boolean;
};

export const FEATURED_SYLLABI: FeaturedSyllabus[] = [
  {
    slug: "kharidar",
    nameEn: "Kharidar",
    nameNe: "खरिदार",
    blurb: "Non-gazetted second class. Paper I MCQ, Office Management, Job Knowledge.",
    pages: 13,
    practiceHref: "/app/loksewa",
    hasSummary: true,
    hasTyping: true,
  },
  {
    slug: "nayab-subba",
    nameEn: "Nayab Subba",
    nameNe: "नायब सुब्बा",
    blurb: "Non-gazetted first class. Paper I, Paper II Contemporary Studies, Paper III.",
    pages: 23,
    practiceHref: "/app/loksewa",
    hasTyping: true,
  },
  {
    slug: "section-officer",
    nameEn: "Section Officer",
    nameNe: "शाखा अधिकृत",
    blurb: "Gazetted third class. Administrative Aptitude Test and three main papers.",
    pages: 49,
    practiceHref: "/app/loksewa",
    hasTyping: true,
  },
];

export function getFeaturedSyllabus(slug: string) {
  return FEATURED_SYLLABI.find((s) => s.slug === slug);
}

export type PscSyllabusEntry = {
  service: string;
  text: string;
  papers: [string, string][];
};

// Every entry links to a file on psc.gov.np/site_uploads/course/
export const PSC_ENTRIES = pscIndex as PscSyllabusEntry[];
