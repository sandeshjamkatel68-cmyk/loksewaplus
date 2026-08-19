import type {
  Category,
  GroupMessage,
  LeaderboardEntry,
  Notice,
  Question,
  Topic,
} from "./types";

export const currentUser = {
  name: "Sujan Thapa",
  email: "sujan.thapa@example.com",
  levelTag: "KHARIDAR",
  xp: 4820,
  rank: 340,
  examsTaken: 12,
  averageScore: 78,
  streakDays: 21,
};

export const categories: Category[] = [
  {
    id: "cat-police",
    code: "GOV-01",
    nameEn: "Nepal Police",
    nameNe: "नेपाल प्रहरी",
    slug: "nepal-police",
    descriptionEn: "Inspector, ASI, and Constable level examinations.",
    descriptionNe: "इन्स्पेक्टर, सहायक निरीक्षक र कन्स्टेबल तहका परीक्षाहरू।",
    modules: 12,
    icon: "shield",
  },
  {
    id: "cat-shikshak",
    code: "EDU-02",
    nameEn: "Shikshak Sewa",
    nameNe: "शिक्षक सेवा",
    slug: "shikshak-sewa",
    descriptionEn: "Primary, Lower Secondary, and Secondary levels.",
    descriptionNe: "प्राथमिक, निम्न माध्यमिक र माध्यमिक तह।",
    modules: 18,
    icon: "grad-cap",
  },
  {
    id: "cat-bank",
    code: "FIN-03",
    nameEn: "Bank & Financial",
    nameNe: "बैंकिङ तथा वित्तीय",
    slug: "bank-financial",
    descriptionEn: "NRB, RBB, NBL, and ADBL preparation materials.",
    descriptionNe: "NRB, RBB, NBL, र ADBL तयारी सामग्रीहरू।",
    modules: 24,
    icon: "bank",
  },
  {
    id: "cat-kharidar",
    code: "CIV-04",
    nameEn: "Civil Service (Kharidar)",
    nameNe: "खरिदार",
    slug: "kharidar",
    descriptionEn: "Content currently under revision by the commission.",
    descriptionNe: "सामग्री हाल आयोगद्वारा पुनरावलोकनमा छ।",
    modules: 0,
    icon: "file-lock",
    locked: true,
  },
];

export const topics: Topic[] = [
  {
    id: "topic-history-geo",
    subjectId: "subj-gk",
    nameEn: "Nepal History & Geography",
    nameNe: "नेपालको इतिहास र भूगोल",
    slug: "history-geography",
    setNumber: "1.1",
    questionCount: 50,
    durationMinutes: 45,
    difficulty: "medium",
    bestScorePct: 84,
    attempts: 2,
  },
  {
    id: "topic-constitution",
    subjectId: "subj-gk",
    nameEn: "Constitution of Nepal",
    nameNe: "नेपालको संविधान",
    slug: "constitution",
    setNumber: "1.2",
    questionCount: 50,
    durationMinutes: 45,
    difficulty: "medium",
    bestScorePct: 61,
    attempts: 1,
  },
  {
    id: "topic-economic-dev",
    subjectId: "subj-gk",
    nameEn: "Economic Development",
    nameNe: "आर्थिक विकास",
    slug: "economic-development",
    setNumber: "1.3",
    questionCount: 50,
    durationMinutes: 45,
    difficulty: "medium",
    progressPct: 48,
  },
  {
    id: "topic-science-tech",
    subjectId: "subj-gk",
    nameEn: "Science & Technology",
    nameNe: "विज्ञान र प्रविधि",
    slug: "science-technology",
    setNumber: "1.4",
    questionCount: 50,
    durationMinutes: 45,
    difficulty: "medium",
  },
  {
    id: "topic-intl-relations",
    subjectId: "subj-gk",
    nameEn: "International Relations",
    nameNe: "अन्तर्राष्ट्रिय सम्बन्ध",
    slug: "international-relations",
    setNumber: "1.5",
    questionCount: 50,
    durationMinutes: 45,
    difficulty: "medium",
  },
  {
    id: "topic-current-affairs",
    subjectId: "subj-gk",
    nameEn: "Current Affairs 2080",
    nameNe: "समसामयिक मामिला",
    slug: "current-affairs-2080",
    setNumber: "1.6",
    questionCount: 50,
    durationMinutes: 45,
    difficulty: "hard",
    premium: true,
    locked: true,
  },
];

export const optionSets: { label: "A" | "B" | "C" | "D"; en: string; ne: string }[][] = [];

export const questions: Question[] = [
  {
    id: "q-1",
    questionEn: "Which is the first bank of Nepal?",
    questionNe: "नेपालको पहिलो बैंक कुन हो?",
    explanationEn:
      "Nepal Bank Limited is the first bank of Nepal. It was established on Kartik 30, 1994 BS. In the context of this specific Kharidar set, it is frequently asked to test basic economic history knowledge.",
    explanationNe:
      "नेपाल बैंक लिमिटेड नेपालको पहिलो बैंक हो। यसको स्थापना वि.सं. १९९४ कार्तिक ३० गते भएको थियो।",
    options: [
      { id: "q-1-a", label: "A", textEn: "Rastriya Banijya Bank", textNe: "राष्ट्रिय वाणिज्य बैंक" },
      { id: "q-1-b", label: "B", textEn: "Nepal Rastra Bank", textNe: "नेपाल राष्ट्र बैंक" },
      { id: "q-1-c", label: "C", textEn: "Nepal Bank Limited", textNe: "नेपाल बैंक लिमिटेड" },
      { id: "q-1-d", label: "D", textEn: "Agricultural Development Bank", textNe: "कृषि विकास बैंक" },
    ],
    correctOptionId: "q-1-c",
    difficulty: "medium",
    marks: 1,
    subjectNameEn: "General Knowledge",
    subjectNameNe: "सामान्य ज्ञान",
    source: "Loksewa 2078 Kharidar, Set B",
  },
  {
    id: "q-2",
    questionEn: "Where is Mount Everest located?",
    questionNe: "सगरमाथा कहाँ अवस्थित छ?",
    explanationEn: "Mount Everest lies on the border of Nepal and China (Tibet), in the Mahalangur Himal range.",
    explanationNe: "सगरमाथा नेपाल र चीन (तिब्बत) को सीमानामा महालंगुर हिमालमा अवस्थित छ।",
    options: [
      { id: "q-2-a", label: "A", textEn: "India", textNe: "भारत" },
      { id: "q-2-b", label: "B", textEn: "Nepal", textNe: "नेपाल" },
      { id: "q-2-c", label: "C", textEn: "China", textNe: "चीन" },
      { id: "q-2-d", label: "D", textEn: "Bhutan", textNe: "भुटान" },
    ],
    correctOptionId: "q-2-b",
    difficulty: "easy",
    marks: 1,
    subjectNameEn: "General Knowledge",
    subjectNameNe: "सामान्य ज्ञान",
  },
  {
    id: "q-3",
    questionEn:
      "According to the Constitution of Nepal (2072), in which part are the emergency powers provisioned?",
    questionNe: "नेपालको संविधान (२०७२) अनुसार संकटकालीन व्यवस्था कुन भागमा गरिएको छ?",
    explanationEn:
      "As per Part 27, Article 273 of the Constitution of Nepal, the President may declare a state of emergency in the event of war, external aggression, armed rebellion, extreme economic disarray, natural calamity, or epidemic.",
    explanationNe:
      "नेपालको संविधानको भाग २७ धारा २७३ बमोजिम राष्ट्रपतिले युद्ध, बाह्य आक्रमण, सशस्त्र विद्रोह, चरम आर्थिक विश्रृंखलता, प्राकृतिक विपद वा महामारीका कारण संकटकालीन अवस्थाको घोषणा गर्न सक्नेछ।",
    options: [
      { id: "q-3-a", label: "A", textEn: "Part 27 (Part 27)", textNe: "भाग २७ (Part 27)" },
      { id: "q-3-b", label: "B", textEn: "Part 30 (Part 30)", textNe: "भाग ३० (Part 30)" },
      { id: "q-3-c", label: "C", textEn: "Part 32 (Part 32)", textNe: "भाग ३२ (Part 32)" },
      { id: "q-3-d", label: "D", textEn: "Part 35 (Part 35)", textNe: "भाग ३५ (Part 35)" },
    ],
    correctOptionId: "q-3-a",
    difficulty: "hard",
    marks: 1,
    subjectNameEn: "Constitution & Law",
    subjectNameNe: "संविधान तथा कानुन",
  },
];

export const leaderboard: LeaderboardEntry[] = [
  { rank: 1, name: "Nisha P.", xp: 15200, levelTag: "KHARIDAR" },
  { rank: 2, name: "Bimal K.", xp: 12400, levelTag: "KHARIDAR" },
  { rank: 3, name: "Ramesh B.", xp: 11100, levelTag: "NAYAB SUBBA" },
  { rank: 4, name: "Anjali Gurung", xp: 10400, levelTag: "KHARIDAR", delta: 120 },
  { rank: 5, name: "Dipendra S.", xp: 9850, levelTag: "NAYAB SUBBA", delta: 45 },
  { rank: 6, name: "Kamal K.C.", xp: 9100, levelTag: "KHARIDAR", delta: -12 },
  { rank: 340, name: "Sujan Thapa", xp: 4820, levelTag: "KHARIDAR", delta: 72 },
];

export const groupMessages: GroupMessage[] = [
  {
    id: "gm-1",
    authorName: "Anjali Gurung",
    body: "यो प्रश्नको उत्तर के होला? (What would be the answer to this question?)",
    questionCard: { number: 14, text: "Nepal's first bank?" },
    timestamp: "10:02 AM",
  },
  {
    id: "gm-2",
    authorName: "You",
    self: true,
    body: "I've uploaded the notes for the Constitution section.",
    attachment: { name: "Constitution notes.pdf", sizeLabel: "2.4 MB", pages: "14 pages" },
    timestamp: "10:11 AM",
  },
  {
    id: "gm-3",
    authorName: "Dipendra S.",
    body: "Thanks! These are really helpful.",
    timestamp: "10:14 AM",
  },
];

export const notices: Notice[] = [
  {
    id: "n-1",
    titleEn: "Kharidar syllabus update for next month's exam",
    titleNe: "अर्को महिनाको परीक्षाका लागि खरिदार पाठ्यक्रम अद्यावधिक",
    date: "Oct 12, 2023",
    priority: "high",
  },
  {
    id: "n-2",
    titleEn: "System maintenance scheduled for Saturday night",
    titleNe: "शनिबार राति प्रणाली मर्मत तालिका बनाइएको छ",
    date: "Oct 10, 2023",
    priority: "normal",
  },
];
