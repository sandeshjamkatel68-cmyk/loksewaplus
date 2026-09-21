// Official Lok Sewa Aayog (Public Service Commission, Nepal) syllabi,
// transcribed from the published PDFs. Marks, question counts and topic
// wording follow the Commission's documents. Do not paraphrase numbers:
// re-check against the PDF (linked per exam) before editing.

export type SyllabusUnit = {
  /** Unit number as printed, e.g. "1" or "2.3" */
  no: string;
  titleNe?: string;
  titleEn?: string;
  /** Marks line as printed, e.g. "6 questions x 2 marks = 12 marks" */
  marks?: string;
  /** Bullet topics, in the language they are printed in the source */
  topics: { no: string; ne?: string; en?: string }[];
};

export type SyllabusPaper = {
  key: string;
  titleNe: string;
  titleEn: string;
  fullMarks: number;
  passMarks?: number;
  format: string;
  questions: string;
  time: string;
  /** Sections inside the paper (Section A / B / C ...) */
  sections: {
    label: string;
    marks: string;
    units: SyllabusUnit[];
    note?: string;
  }[];
  note?: string;
  /** Category slug in the practice area to send people to */
  practiceHref?: string;
};

export type SyllabusExam = {
  slug: string;
  nameEn: string;
  nameNe: string;
  levelEn: string;
  summary: string;
  approved: string;
  sourceUrl: string;
  sourceLabel: string;
  stages: { stage: string; marks: number; note?: string }[];
  rules: string[];
  papers: SyllabusPaper[];
  finalStage: { subject: string; marks: number; format: string; time?: string }[];
};

const CS_NOTE_NE =
  "उल्लिखित विषयसँग सम्बन्धित संवैधानिक व्यवस्था र सम्बन्धित ऐन तथा नियमावलीका बारेमा सामान्य जानकारी राख्नु पर्नेछ।";

export const KHARIDAR: SyllabusExam = {
  slug: "kharidar",
  nameEn: "Kharidar",
  nameNe: "खरिदार",
  levelEn: "Non-gazetted Second Class (Non-technical: Judicial, Administration, Audit, Parliament services and equivalent posts)",
  summary:
    "Integrated and Unified Examination System: a 100-mark screening test, then 200 marks of written papers, then a 40-mark final stage.",
  approved: "Syllabus approved 2081/03/20, applies to advertisements from fiscal year 2081/82",
  sourceUrl: "https://media.edusanjal.com/u/kharidar.pdf",
  sourceLabel: "Lok Sewa Aayog syllabus (PDF)",
  stages: [
    { stage: "Stage I, Preliminary (Paper I)", marks: 100, note: "Screening only, pass mark 45. Marks are not added to the main exam." },
    { stage: "Stage II, Main (Papers II and III)", marks: 200, note: "Two subjective papers, 100 marks each, pass mark 40 in each." },
    { stage: "Final stage", marks: 40, note: "Computer skill test 10 + interview 30." },
  ],
  rules: [
    "Written exam question paper is in Nepali; English terms may appear in brackets to make a subject clear.",
    "Wrong MCQ answer: 20 percent of the marks for that question are deducted. No answer means no deduction.",
    "No calculator of any kind is allowed in the MCQ paper.",
    "Only Stage I qualifiers sit Stage II; only Stage II qualifiers reach the final stage.",
    "Final result is based on the total of the main exam and the final stage.",
    "Laws, acts and rules named in the syllabus count as they stood 3 months before the exam date, including amendments.",
    "In the subjective papers each section gets its own answer sheet; answer each section's questions in that sheet.",
  ],
  papers: [
    {
      key: "p1",
      titleNe: "प्रथम पत्र: सामान्य ज्ञान तथा आधारभूत कार्यालय सीप परीक्षण",
      titleEn: "Paper I: General Knowledge and Basic Office Skills Test",
      fullMarks: 100,
      passMarks: 45,
      format: "Objective, multiple choice",
      questions: "50 questions x 2 marks",
      time: "45 minutes",
      practiceHref: "/app/loksewa",
      sections: [
        {
          label: "Section A: General Knowledge",
          marks: "30 questions x 2 marks = 60 marks",
          note: "Questions are drawn in a 60:40 split between Level I and Level II (18 and 12 of the 30).",
          units: [
            {
              no: "1",
              titleEn: "Solar System and Geography",
              titleNe: "सौर्यमण्डल र भूगोल",
              marks: "6 questions x 2 = 12 marks",
              topics: [
                { no: "1.1", en: "General information on solar system and earth." },
                { no: "1.2", en: "Geography of the world: continent, ocean, pole, latitude, longitude, time, distance, mountains, earthquake, volcano, rivers, glaciers, lakes, climate." },
                { no: "1.3", en: "Geography of Nepal: geographical location, relief features and natural resources (water resources, animals, plants, soils, minerals, mountains)." },
              ],
            },
            {
              no: "2",
              titleEn: "History",
              titleNe: "इतिहास",
              marks: "6 questions x 2 = 12 marks",
              topics: [
                { no: "2.1", en: "History of the world: Industrial revolution, French revolution, American War of independence, Russian revolution (October), First and Second World Wars and the Indian movement for independence: events, causes and effects." },
                { no: "2.2.1", en: "History of Nepal: social, economic and political conditions of the Kirati, Lichhavi and Malla periods." },
                { no: "2.2.2", en: "Modern history of Nepal (from unification to the present): notable political events, social, cultural and economic conditions." },
              ],
            },
            {
              no: "3",
              titleEn: "Social and Economic Aspect of Nepal and Polity",
              titleNe: "नेपालको सामाजिक, आर्थिक अवस्था र शासनपद्धति",
              marks: "6 questions x 2 = 12 marks",
              topics: [
                { no: "3.1", en: "Social aspect: traditions, norms, values, religions, ethnicity, languages, cultures, arts, literature, music, cultural heritage." },
                { no: "3.2", en: "Economic indicators: economic growth, GDP, per capita income, remittance, foreign investment, foreign co-operation." },
                { no: "3.3", en: "Economic status of Nepal: agriculture, industry, trade, tourism, transportation, communication, development planning." },
                { no: "3.4", en: "Polity and governance of Nepal: constitution, federal system, political system." },
              ],
            },
            {
              no: "4",
              titleEn: "Science, Technology, Public Health and Environment",
              titleNe: "विज्ञान प्रविधि, जनस्वास्थ्य र वातावरण",
              marks: "6 questions x 2 = 12 marks",
              topics: [
                { no: "4.1", en: "Recent scientific activities and major inventions of science with direct impact on human life." },
                { no: "4.2", en: "General information on health, food and nutrition." },
                { no: "4.3", en: "Ecology, bio-diversity, sustainable development, climate change, environment management, pollution, population, urbanization, settlement (migration)." },
              ],
            },
            {
              no: "5",
              titleEn: "International Relations and Current Affairs",
              titleNe: "अन्तर्राष्ट्रिय सम्बन्ध र समसामयिक गतिविधिहरू",
              marks: "6 questions x 2 = 12 marks",
              topics: [
                { no: "5.1", en: "International affairs and institutions: the UNO and regional organizations (SAARC, ASEAN, EU)." },
                { no: "5.2", en: "Current affairs of national and international importance, and noted personalities and thinkers." },
              ],
            },
          ],
        },
        {
          label: "Section B: Basic Office Skills Test (BOST)",
          marks: "20 questions x 2 marks = 40 marks",
          note:
            "Two questions from each of the ten tests below. Set at Class X level, it tests logical thinking on a set of rules and common sense rather than memorised facts.",
          units: [
            { no: "1", titleEn: "Verification test", topics: [{ no: "", en: "Check or find errors, similarities or differences in data, numbers or verbal information." }] },
            { no: "2", titleEn: "Completion", topics: [{ no: "", en: "Complete a blank space, series, pattern or matrix logically (verbal, numerical or pictorial)." }] },
            { no: "3", titleEn: "Classification", topics: [{ no: "", en: "Classify or pick out the odd one, logically (verbal, numerical or pictorial)." }] },
            { no: "4", titleEn: "Analogy", topics: [{ no: "", en: "Find the relation between verbal, numerical or pictorial details." }] },
            { no: "5", titleEn: "Filing aptitude test", topics: [{ no: "", en: "Arrange filing items or operations alphabetically, numerically or chronologically." }] },
            { no: "6", titleEn: "Follows instructions", topics: [{ no: "", en: "Solve by following the written instructions exactly." }] },
            { no: "7", titleEn: "Numerical reasoning test", topics: [{ no: "", en: "Fundamental arithmetic operations." }] },
            { no: "8", titleEn: "Coding and Matching test", topics: [{ no: "", en: "Coding and matching of verbal or numerical details." }] },
            { no: "9", titleEn: "Analytical reasoning test", topics: [{ no: "", en: "Verbal, numerical or pictorial analytical reasoning." }] },
            { no: "10", titleEn: "Direction and Distance sense test", topics: [{ no: "", en: "Find direction and distance." }] },
          ],
        },
      ],
    },
    {
      key: "p2",
      titleNe: "द्वितीय पत्र: कार्यालय व्यवस्थापन",
      titleEn: "Paper II: Office Management",
      fullMarks: 100,
      passMarks: 40,
      format: "Subjective, short and long answers",
      questions: "12 questions x 5 marks and 4 questions x 10 marks",
      time: "2 hours 30 minutes",
      practiceHref: "/app/loksewa",
      sections: [
        {
          label: "Section A: 40 marks",
          marks: "4 x 5 = 20 marks and 2 x 10 = 20 marks",
          units: [
            {
              no: "1",
              titleNe: "कार्यालय व्यवस्थापन",
              titleEn: "Office Management",
              topics: [
                { no: "1.1.1", ne: "कार्यालय (Office): परिचय, महत्व, कार्य र प्रकार" },
                { no: "1.1.2", ne: "सहायक कर्मचारीका कार्य र गुणहरू" },
                { no: "1.1.3", ne: "कार्यालय स्रोत साधन (Office Resources): परिचय र प्रकार" },
                { no: "1.1.4", ne: "कार्यालयमा सञ्चारको महत्व, किसिम र साधन" },
                { no: "1.2.1", ne: "पत्र व्यवहार (Correspondence): परिचय, उद्देश्य र चिठी/पत्रका गुणहरू; चिठीका प्रकार (प्रयोग र प्राथमिकताको आधारमा); दर्ता र चलानी (Registration and Dispatch); सूचना (Information/Notice), परिपत्र (Circular), तोक आदेश (Order)" },
                { no: "1.2.2", ne: "टिप्पणी लेखन र टिप्पणी तयार पार्दा ध्यान दिनुपर्ने कुराहरू" },
                { no: "1.2.3", ne: "प्रतिवेदन लेखन: परिचय, तयार पार्दा ध्यान दिनुपर्ने कुराहरू र प्रकार" },
                { no: "1.3", ne: "अभिलेख व्यवस्थापन (Record Management): अभिलेखको परिचय, उद्देश्य र प्रकार; आधुनिक प्रविधिको प्रयोग; फाइलिङ (Filing): परिचय, आवश्यकता, विधि एवं तरिकाहरू; अनुक्रमणिका (Indexing) को परिचय, महत्व र प्रकार" },
                { no: "1.4", ne: "बैठक व्यवस्थापन तथा निर्णय अभिलेख (Minuting)" },
                { no: "1.5", ne: "जनसम्पर्क र सेवाग्राही गुनासो व्यवस्थापनको तरिका र विधि" },
              ],
            },
          ],
        },
        {
          label: "Section B: 30 marks",
          marks: "2 x 5 = 10 marks and 2 x 10 = 20 marks",
          units: [
            {
              no: "2",
              titleNe: "संविधान र नागरिक सचेतना",
              titleEn: "Constitution and Civic Awareness",
              topics: [
                { no: "2.1.1", ne: "नेपालको संविधान: मौलिक हक र कर्तव्य" },
                { no: "2.1.2", ne: "नेपालको संविधान: राज्यको निर्देशक सिद्धान्त, नीति तथा दायित्व" },
                { no: "2.2", ne: "देहायका संगठनको परिचय तथा कार्यहरू: अख्तियार दुरुपयोग अनुसन्धान आयोग; महालेखा परीक्षकको कार्यालय; लोक सेवा आयोग; निर्वाचन आयोग; राष्ट्रिय मानव अधिकार आयोग; प्रधानमन्त्री तथा मन्त्रिपरिषद्को कार्यालय; संघीय मामिला तथा सामान्य प्रशासन मन्त्रालय; संघीय संसद सचिवालय" },
                { no: "2.3", ne: "नागरिक सचेतना (Civic Conscience): चारित्रिक विकास, मानवीय मूल्य मान्यता, नागरिक कर्तव्य र दायित्व तथा अनुशासन र सकारात्मक सोच" },
              ],
            },
          ],
        },
        {
          label: "Section C: 30 marks",
          marks: "6 x 5 = 30 marks",
          note: CS_NOTE_NE,
          units: [
            {
              no: "3",
              titleNe: "सामान्य गणित",
              titleEn: "General Mathematics",
              topics: [
                { no: "3.1", ne: "गणितका आधारभूत क्रियाहरू तथा ऐकिक नियम" },
                { no: "3.2", ne: "भिन्न, दशमलव, प्रतिशत र अनुपात" },
                { no: "3.3", ne: "नाफा, नोक्सान र छुट" },
                { no: "3.4", ne: "कर, कमिसन र ह्रासकट्टी" },
                { no: "3.5", ne: "साधारण ब्याज र मिश्रित ब्याज" },
                { no: "3.6", ne: "औसत" },
                { no: "3.7", ne: "घरायसी अङ्कगणित: बिजुली, पानी र टेलिफोनको महसुल तथा मुद्रा विनिमय सम्बन्धी सरल समस्या" },
                { no: "3.8", ne: "क्षेत्रमिति: लम्बाइ, चौडाई, परिमिति, क्षेत्रफल र आयतन" },
              ],
            },
          ],
        },
      ],
    },
    {
      key: "p3",
      titleNe: "तृतीय पत्र: कार्य ज्ञान सम्बन्धी",
      titleEn: "Paper III: Job Knowledge Related",
      fullMarks: 100,
      passMarks: 40,
      format: "Subjective, short and long answers",
      questions: "8 questions x 5 marks and 6 questions x 10 marks",
      time: "2 hours 30 minutes",
      practiceHref: "/app/loksewa",
      sections: [
        {
          label: "Section A: 35 marks",
          marks: "3 x 5 = 15 marks and 2 x 10 = 20 marks",
          units: [
            {
              no: "1",
              titleNe: "सार्वजनिक सेवा व्यवस्थापन",
              titleEn: "Public Service Management",
              topics: [
                { no: "1.1.1", ne: "निजामती सेवा ऐन र नियमावलीमा भएका देहायका व्यवस्थाहरू" },
                { no: "1.1.2", ne: "निजामती सेवाको गठन, पदपूर्ति गर्ने तरिका र प्रक्रियाहरू" },
                { no: "1.1.3", ne: "कर्मचारीको नियुक्ति, सरुवा, बढुवा, बिदा, विभागीय सजाय र अवकाश" },
                { no: "1.1.4", ne: "कर्मचारीले पालन गर्नुपर्ने आचरण र कर्तव्यहरू" },
                { no: "1.2", ne: "सार्वजनिक सेवा प्रवाहको अर्थ र महत्व तथा सेवा प्रवाह गर्ने निकाय, तरिका र माध्यमहरू" },
                { no: "1.3", ne: "सार्वजनिक बडापत्र (Public Charter): महत्व र आवश्यकता" },
                { no: "1.4", ne: "सुशासन (व्यवस्थापन तथा सञ्चालन) ऐन, २०६४ को परिच्छेद १, २, ४ र ५" },
                { no: "1.5", ne: "सूचनाको हक सम्बन्धी ऐन, २०६४ को परिच्छेद १, २ र ४" },
                { no: "1.6", ne: "भ्रष्टाचार निवारण ऐन, २०५९ को परिच्छेद १ र २" },
                { no: "1.7", ne: "संघ, प्रदेश र स्थानीय तह (समन्वय तथा अन्तरसम्बन्ध) ऐन, २०७७ को परिच्छेद २" },
                { no: "1.8", ne: "खाद्य अधिकार तथा खाद्य सम्प्रभुता ऐन, २०७५ परिच्छेद १, २ र ३" },
                { no: "1.9", ne: "व्यक्तिगत घटना दर्ता (Vital Registration)" },
                { no: "1.10", ne: "राष्ट्रिय परिचय-पत्र (National Identity Card)" },
                { no: "1.11", ne: "विद्युतीय शासन प्रणाली (E-governance) को सामान्य परिचय" },
                { no: "1.12", ne: "सूचना तथा सञ्चार प्रविधिको महत्व र प्रयोग गर्दा अपनाउनु पर्ने सावधानीहरू" },
              ],
            },
          ],
        },
        {
          label: "Section B: 35 marks",
          marks: "3 x 5 = 15 marks and 2 x 10 = 20 marks",
          units: [
            {
              no: "2",
              titleNe: "लेखा प्रणाली र आर्थिक प्रशासन",
              titleEn: "Accounting System and Financial Administration",
              topics: [
                { no: "2.1", ne: "लेखा र लेखा प्रणाली: परिचय, उद्देश्य र विशेषताहरू" },
                { no: "2.2", ne: "बजेट अनुमान र स्वीकृति तथा मन्त्रालयगत बजेट सूचना प्रणाली (LMBIS) सम्बन्धी जानकारी" },
                { no: "2.3", ne: "खाता सूची (Charts of Accounts), एकलखाता कोष (TSA), राजश्व व्यवस्थापन सूचना प्रणाली (RMIS) र कम्प्युटराइज्ड सरकारी लेखा प्रणाली (CGAS) र धरौटी लेखा" },
                { no: "2.4", ne: "गोश्वारा भौचर, बैक नगदी किताब, बजेट हिसाब, मास्केबारी, खर्चको फाँटबारी, बैक हिसाब विवरण, आर्थिक विवरण सम्बन्धी जानकारी" },
              ],
            },
            {
              no: "3",
              titleNe: "सार्वजनिक खरिद तथा जिन्सी व्यवस्थापन",
              titleEn: "Public Procurement and Store Management",
              topics: [
                { no: "3.1", ne: "सार्वजनिक खरिद व्यवस्थापन: उद्देश्य, महत्व, विधि र प्रक्रिया" },
                { no: "3.2", ne: "जिन्सी व्यवस्थापन: माग फाराम, खरिद आदेश, दाखिला रिपोर्ट, जिन्सी खाता, जिन्सी निरीक्षण, खरिद र लिलाम" },
                { no: "3.3", ne: "सरकारी सम्पत्ति व्यवस्थापन प्रणाली (PAMS) सम्बन्धी जानकारी" },
              ],
            },
            {
              no: "4",
              titleNe: "सार्वजनिक वित्त व्यवस्थापन र लेखापरीक्षण प्रणाली",
              titleEn: "Public Financial Management and Audit System",
              topics: [
                { no: "4.1", ne: "लेखापरीक्षणको परिचय, उद्देश्य र प्रकार" },
                { no: "4.2", ne: "बेरुजु, बेरुजु फछ्र्यौट, बेरुजु लगत र सम्परीक्षण" },
                { no: "4.3", ne: "मूल्य अभिवृद्धि कर: परिचय, दर्ता र खारेजी प्रक्रिया, कर विवरण दाखिला, कर कट्टी सम्बन्धी व्यवस्था तथा कर लाग्ने र नलाग्ने वस्तु सम्बन्धी जानकारी" },
                { no: "4.4", ne: "आर्थिक कार्यविधि तथा वित्तिय उत्तरदायित्व ऐन, २०७६ (आन्तरिक नियन्त्रण तथा लेखापरीक्षण र वित्तिय उत्तरदायित्व, जिम्मेवारी एवं जवाफदेहिता सम्बन्धी व्यवस्था)" },
                { no: "4.5", ne: "आयकर ऐन, २०५८ को परिच्छेद १७ (भुक्तानी कर कट्टी सम्बन्धी व्यवस्था)" },
                { no: "4.6", ne: "लेखापरीक्षण ऐन, २०७५ (दफा ८: लेखापरीक्षण गर्ने विषय)" },
              ],
            },
          ],
        },
        {
          label: "Section C: 30 marks",
          marks: "2 x 5 = 10 marks and 2 x 10 = 20 marks",
          note: CS_NOTE_NE,
          units: [
            {
              no: "5",
              titleNe: "कानून र न्याय सम्बन्धी जानकारी",
              titleEn: "Law and Justice",
              topics: [
                { no: "5.1", ne: "कानूनको अर्थ, महत्व र कानूनका स्रोतहरू" },
                { no: "5.2", ne: "ऐन, नियम, विनियम, गठन आदेश र राजपत्रको सामान्य परिचय" },
                { no: "5.3", ne: "अदालतका तह, संरचना र क्षेत्राधिकार" },
                { no: "5.4", ne: "हकदैया, हदम्याद, म्याद र तारिखको परिचय" },
                { no: "5.5", ne: "लिखतमा पुर्‍याउनु पर्ने रीत, दर्ता र दरपीठ" },
                { no: "5.6", ne: "म्याद तामेली" },
                { no: "5.7", ne: "जाहेरी दरखास्त, पक्राउ पुर्जी, बरामदी मुचुल्का, अभियोगपत्र र प्रारम्भिक सुनुवाइ" },
                { no: "5.8", ne: "निःशुल्क कानूनी सहायता" },
                { no: "5.9", ne: "मुलुकी देवानी संहिता र देवानी कार्यविधि संहिताका प्रमुख विशेषताहरू" },
                { no: "5.10", ne: "मुलुकी अपराध संहिता र मुलुकी फौजदारी कार्यविधि संहिताका प्रमुख विशेषताहरू" },
              ],
            },
          ],
        },
      ],
    },
  ],
  finalStage: [
    { subject: "Computer Skill Test", marks: 10, format: "Practical", time: "15 minutes" },
    { subject: "Interview", marks: 30, format: "Oral" },
  ],
};

export const SYLLABUS_EXAMS: SyllabusExam[] = [KHARIDAR];

export function getSyllabusExam(slug: string) {
  return SYLLABUS_EXAMS.find((e) => e.slug === slug);
}
