// Real Loksewa Aayog syllabus document for this exam (नायब सुब्बा / level
// 5, सङ्गठित संस्था पूर्वयोग्यता परीक्षा — सामान्य अध्ययन, सार्वजनिक व्यवस्थापन
// तथा आधारभूत सक्षमता परीक्षण). Hardcoded rather than read live from the
// categories/subjects/topics tables — those tables are still what a
// question actually gets tagged to, and CSV imports/admin edits can
// rename or merge them over time, but the *browsing structure* (all 10
// chapters, every numbered sub-topic, always present and in order)
// should never depend on that being in a clean state. Each sub-topic
// has its own dedicated `topics` row (one-to-one — every DB topic slug
// below is unique), so a CSV row's topic_path determines exactly which
// sub-topic a question lands in: e.g. `topic_path` ending in "World
// Geography: Physical, Social & Economic Geography" always lands under
// 1.1, never 1.2, because those are two distinct topic rows with two
// distinct slugs. If a sub-topic's slug ever needs to point at a
// different/renamed topics row, only this file needs updating.
export type SyllabusTopic = { ne: string; en: string; slug: string };

export type SyllabusChapter = {
  numberNe: string;
  numberEn: number;
  titleNe: string;
  titleEn: string;
  marksNe: string;
  slug: string;
  topics: SyllabusTopic[];
  note?: string;
};

export const PRETEST_SYLLABUS: SyllabusChapter[] = [
  {
    numberNe: "१",
    numberEn: 1,
    titleNe: "भूगोल, जनसंख्या र वातावरण",
    titleEn: "Geography, Population & Environment",
    marksNe: "१० अङ्क",
    slug: "geography-population-environment",
    topics: [
      { ne: "विश्वको भूगोल : भौतिक, सामाजिक र आर्थिक भूगोल", en: "World Geography: Physical, Social & Economic Geography", slug: "world-geography-physical-social-economic-geography" },
      { ne: "नेपालको भूगोल: धरातलीय स्वरूप, हावापानी र प्राकृतिक स्रोत", en: "Nepal's Geography: Terrain, Climate & Natural Resources", slug: "nepal-s-geography-terrain-climate-natural-resources" },
      { ne: "जनसंख्या र बसोबास: जनसंख्या, बसाइसराइ, शहरीकरण र जनसांख्यिक लाभांश", en: "Population & Settlement: Population, Migration, Urbanization & Demographic Dividend", slug: "population-settlement-population-migration-urbanization-demographic-dividend" },
      { ne: "जैविक विविधता, दिगो विकास, जलवायु परिवर्तन र वातावरणीय व्यवस्थापन", en: "Biodiversity, Sustainable Development, Climate Change & Environmental Management", slug: "biodiversity-sustainable-development-climate-change-environmental-management" },
    ],
  },
  {
    numberNe: "२",
    numberEn: 2,
    titleNe: "इतिहास, संस्कृति र सामाजिक व्यवस्था",
    titleEn: "History, Culture & Social System",
    marksNe: "१० अङ्क",
    slug: "history-culture-social-system",
    topics: [
      { ne: "विश्वका प्रमुख ऐतिहासिक घटना", en: "Major World Historical Events", slug: "major-world-historical-events" },
      { ne: "नेपालको इतिहास : प्राचीन कालदेखि आधुनिक कालसम्मको सामाजिक-आर्थिक, राजनीतिक र प्रशासनिक विकासक्रम", en: "History of Nepal: Socio-economic, Political & Administrative Development from Ancient to Modern Times", slug: "history-of-nepal-socio-economic-political-administrative-development-from-ancient-to-modern-times" },
      { ne: "नेपालको सामाजिक-सांस्कृतिक विविधताः जातजाति, भाषा, धर्म, रीतिरिवाज, परम्परा, कला, साहित्य र राष्ट्रिय पहिचान", en: "Nepal's Socio-cultural Diversity: Ethnicity, Language, Religion, Customs, Tradition, Art, Literature & National Identity", slug: "nepal-s-socio-cultural-diversity-ethnicity-language-religion-customs-tradition-art-literature-national-identity" },
    ],
  },
  {
    numberNe: "३",
    numberEn: 3,
    titleNe: "नेपालको आर्थिक विकास",
    titleEn: "Nepal's Economic Development",
    marksNe: "१० अङ्क",
    slug: "nepal-s-economic-development",
    topics: [
      { ne: "कुल गार्हस्थ्य उत्पादन (GDP), राष्ट्रिय आय, मुद्रास्फीति, शोधनान्तर स्थिति (BOP), विप्रेषण (Remittance), वैदेशिक लगानी र वैदेशिक सहायता सम्बन्धी सामान्य जानकारी", en: "GDP, National Income, Inflation, BOP, Remittance, Foreign Investment & Aid — General Information", slug: "gdp-national-income-inflation-bop-remittance-foreign-investment-aid-general-information" },
      { ne: "योजनाबद्ध विकास: वर्तमान आवधिक योजनाको सोच, लक्ष्य, रणनीति र अनुगमन संयन्त्र", en: "Planned Development: Current Periodic Plan's Vision, Goals, Strategy & Monitoring Mechanism", slug: "planned-development-current-periodic-plan-s-vision-goals-strategy-monitoring-mechanism" },
      { ne: "क्षेत्रगत विकास : कृषि, उद्योग, व्यापार, पर्यटन, यातायात, ऊर्जा, शिक्षा, स्वास्थ्य र सूचना तथा सञ्चार प्रविधि", en: "Sectoral Development: Agriculture, Industry, Trade, Tourism, Transport, Energy, Education, Health & ICT", slug: "sectoral-development-agriculture-industry-trade-tourism-transport-energy-education-health-ict" },
      { ne: "वित्तीय र मौद्रिक नीतिको आधारभूत जानकारी", en: "Basic Information on Fiscal & Monetary Policy", slug: "basic-information-on-fiscal-monetary-policy" },
      { ne: "आर्थिक विकासमा सहकारीको भूमिका", en: "Role of Cooperatives in Economic Development", slug: "role-of-cooperatives-in-economic-development" },
    ],
  },
  {
    numberNe: "४",
    numberEn: 4,
    titleNe: "संविधान र शासन व्यवस्था",
    titleEn: "Constitution & Governance System",
    marksNe: "१० अङ्क",
    slug: "constitution-governance-system",
    topics: [
      { ne: "कानूनको अर्थ, स्रोत र महत्त्व", en: "Meaning, Sources & Importance of Law", slug: "meaning-sources-importance-of-law" },
      { ne: "नेपालको संवैधानिक विकासक्रम", en: "Constitutional Development of Nepal", slug: "constitutional-development-of-nepal" },
      { ne: "नेपालको संविधानः मौलिक विशेषता, भाग १ देखि ५ सम्म, संवैधानिक निकाय र अनुसूची", en: "Constitution of Nepal: Fundamental Features, Parts 1–5, Constitutional Bodies & Schedules", slug: "constitution-of-nepal-fundamental-features-parts-1-5-constitutional-bodies-schedules" },
      { ne: "सङ्घीय शासन प्रणाली: सङ्घ, प्रदेश र स्थानीय सरकारको भूमिका", en: "Federal Governance System: Role of Federal, Provincial & Local Government", slug: "federal-governance-system-role-of-federal-provincial-local-government" },
      { ne: "लोकतन्त्र, कानूनको शासन, मानव अधिकार, निर्वाचन प्रणाली, वालिग मताधिकार र सार्वजनिक जवाफदेहिता", en: "Democracy, Rule of Law, Human Rights, Electoral System, Universal Suffrage & Public Accountability", slug: "democracy-rule-of-law-human-rights-electoral-system-universal-suffrage-public-accountability" },
    ],
  },
  {
    numberNe: "५",
    numberEn: 5,
    titleNe: "अन्तर्राष्ट्रिय सम्बन्ध र अन्तर्राष्ट्रिय संघ संस्थाहरू",
    titleEn: "International Relations & International Organizations",
    marksNe: "१० अङ्क",
    slug: "international-relations-international-organizations",
    topics: [
      { ne: "नेपालको द्विपक्षीय सम्बन्ध : सार्क (SAARC) मुलुक, चीन, अमेरिका, बेलायत, रुस, फ्रान्स र जापान", en: "Nepal's Bilateral Relations: SAARC Countries, China, USA, UK, Russia, France & Japan", slug: "nepal-s-bilateral-relations-saarc-countries-china-usa-uk-russia-france-japan" },
      { ne: "संयुक्त राष्ट्र संघ: उद्देश्य, अङ्ग, विशिष्टीकृत निकाय र नेपालको सहभागिता", en: "United Nations: Objectives, Organs, Specialized Agencies & Nepal's Participation", slug: "united-nations-objectives-organs-specialized-agencies-nepal-s-participation" },
      { ne: "क्षेत्रीय संगठनः सार्क (SAARC), बिमस्टेक (BIMSTEC), आसियान (ASEAN), युरोपेली संघ (EU)", en: "Regional Organizations: SAARC, BIMSTEC, ASEAN, EU", slug: "regional-organizations-saarc-bimstec-asean-eu" },
      { ne: "अन्तर्राष्ट्रिय वित्तीय संस्थाः विश्व बैंक, अन्तर्राष्ट्रिय मुद्रा कोष (IMF), एसियाली विकास बैंक (ADB), एसियाली पूर्वाधार लगानी बैंक (AIIB)", en: "International Financial Institutions: World Bank, IMF, ADB, AIIB", slug: "international-financial-institutions-world-bank-imf-adb-aiib" },
      { ne: "क्षेत्रीय र विश्वव्यापी व्यापारिक व्यवस्थाः विश्व व्यापार संगठन (WTO) र साफ्टा (SAFTA)", en: "Regional & Global Trade Systems: WTO & SAFTA", slug: "regional-global-trade-systems-wto-safta" },
    ],
  },
  {
    numberNe: "६",
    numberEn: 6,
    titleNe: "विज्ञान, प्रविधि, जनस्वास्थ्य र समसामयिक विषय",
    titleEn: "Science, Technology, Public Health & Current Affairs",
    marksNe: "१० अङ्क",
    slug: "science-technology-public-health-current-affairs",
    topics: [
      { ne: "नापका प्रणाली र एकाइ तथा तिनको व्यावहारिक प्रयोग", en: "Measurement Systems & Units and Their Practical Use", slug: "measurement-systems-units-and-their-practical-use" },
      { ne: "दैनिक जीवनमा प्रभाव पार्ने वैज्ञानिक आविष्कार र प्राविधिक विकास", en: "Scientific Inventions & Technological Developments Affecting Daily Life", slug: "scientific-inventions-technological-developments-affecting-daily-life" },
      { ne: "कम्प्युटर एप्लिकेसन, सूचना तथा सञ्चार प्रविधि (ICT), डिजिटल सेवा, आधारभूत साइबर सुरक्षा सचेतना, डाटा गोपनीयता (Data Privacy), कृत्रिम बुद्धिमता (AI) र सामाजिक सञ्जाल नैतिकता", en: "Computer Applications, ICT, Digital Services, Basic Cyber Security Awareness, Data Privacy, AI & Social Media Ethics", slug: "computer-applications-ict-digital-services-basic-cyber-security-awareness-data-privacy-ai-social-media-ethics" },
      { ne: "जनस्वास्थ्यः रोग, पोषण, सरसफाइ, खोप र स्वास्थ्य", en: "Public Health: Diseases, Nutrition, Sanitation, Vaccination & Health", slug: "public-health-diseases-nutrition-sanitation-vaccination-health" },
      { ne: "सार्वजनिक महत्वका समसामयिक राष्ट्रिय तथा अन्तर्राष्ट्रिय घटना", en: "Current National & International Events of Public Importance", slug: "current-national-international-events-of-public-importance" },
    ],
  },
  {
    numberNe: "७",
    numberEn: 7,
    titleNe: "कार्यालय र सार्वजनिक व्यवस्थापन",
    titleEn: "Office & Public Administration",
    marksNe: "१० अङ्क",
    slug: "office-public-administration",
    topics: [
      { ne: "कार्यालयको कार्य र लेआउट (Layout)", en: "Office Functions & Layout", slug: "office-functions-layout" },
      { ne: "कार्यालय कार्यविधिः परिपत्र, आदेश, पत्रव्यवहार, प्रतिवेदन, दर्ता, चलानी, फाइलिङ र अभिलेख व्यवस्थापन", en: "Office Procedures: Circulars, Orders, Correspondence, Reports, Registration, Dispatch, Filing & Records Management", slug: "office-procedures-circulars-orders-correspondence-reports-registration-dispatch-filing-records-management" },
      { ne: "कार्यालयमा सञ्चारको महत्व, ई-गभर्नेन्स र डिजिटल कार्यालय प्रणालीको परिचय", en: "Importance of Communication in the Office, E-Governance & Introduction to Digital Office Systems", slug: "importance-of-communication-in-the-office-e-governance-introduction-to-digital-office-systems" },
      { ne: "व्यवस्थापनका सिद्धान्तः योजना, संगठन, जनशक्ति व्यवस्थापन, निर्देशन, समन्वय र नियन्त्रण", en: "Principles of Management: Planning, Organizing, Staffing, Directing, Coordination & Controlling", slug: "principles-of-management-planning-organizing-staffing-directing-coordination-controlling" },
      { ne: "निर्णय प्रक्रिया, सुपरीवेक्षण, उत्प्रेरणा र नेतृत्वको सामान्य परिचय", en: "General Introduction to Decision-Making, Supervision, Motivation & Leadership", slug: "general-introduction-to-decision-making-supervision-motivation-leadership" },
      { ne: "सार्वजनिक सेवा प्रवाहका संयन्त्र, नागरिक बडापत्र र गुनासो व्यवस्थापन", en: "Public Service Delivery Mechanisms, Citizen's Charter & Grievance Management", slug: "public-service-delivery-mechanisms-citizen-s-charter-grievance-management" },
      { ne: "व्यावसायिक कर्तव्य, अनुशासन, नैतिकता र सेवामुखी व्यवहार", en: "Professional Duty, Discipline, Ethics & Service-Oriented Behavior", slug: "professional-duty-discipline-ethics-service-oriented-behavior" },
    ],
  },
  {
    numberNe: "८",
    numberEn: 8,
    titleNe: "सार्वजनिक संस्था सम्बन्धी ज्ञान",
    titleEn: "Public Enterprise Knowledge",
    marksNe: "१० अङ्क",
    slug: "public-enterprise-knowledge",
    topics: [
      { ne: "सार्वजनिक संस्थाः अवधारणा, विकासक्रम, उद्देश्य, महत्व र राष्ट्रिय अर्थतन्त्र एवं सेवा प्रवाहमा यिनको भूमिका", en: "Public Enterprises: Concept, Development, Objectives, Importance & Their Role in the National Economy and Service Delivery", slug: "public-enterprises-concept-development-objectives-importance-their-role-in-the-national-economy-and-service-delivery" },
      { ne: "नेपालमा सार्वजनिक संस्थानको वर्गीकरण र वर्तमान अवस्था", en: "Classification & Current Status of Public Enterprises in Nepal", slug: "classification-current-status-of-public-enterprises-in-nepal" },
      { ne: "संस्थागत सुशासन (Corporate Governance), पारदर्शिता र संस्थागत सामाजिक उत्तरदायित्व (CSR)", en: "Corporate Governance, Transparency & Corporate Social Responsibility (CSR)", slug: "corporate-governance-transparency-corporate-social-responsibility-csr" },
      { ne: "निजीकरण, सार्वजनिक-निजी साझेदारी (PPP) र विश्वव्यापीकरण", en: "Privatization, Public-Private Partnership (PPP) & Globalization", slug: "privatization-public-private-partnership-ppp-globalization" },
      { ne: "मानव संसाधन व्यवस्थापनः भर्ना र कार्यसम्पादन मूल्याङ्कनका आधार", en: "Human Resource Management: Basis of Recruitment & Performance Evaluation", slug: "human-resource-management-basis-of-recruitment-performance-evaluation" },
      { ne: "वित्तीय व्यवस्थापनः संस्थागत बजेट, लेखा र लेखापरीक्षण प्रणाली", en: "Financial Management: Institutional Budget, Accounting & Audit System", slug: "financial-management-institutional-budget-accounting-audit-system" },
      { ne: "सार्वजनिक खरिदको आधारभूत अवधारणा र वित्तीय अनुशासन", en: "Basic Concept of Public Procurement & Financial Discipline", slug: "basic-concept-of-public-procurement-financial-discipline" },
    ],
  },
  {
    numberNe: "९",
    numberEn: 9,
    titleNe: "व्यावहारिक गणित",
    titleEn: "Applied Mathematics",
    marksNe: "१० अङ्क",
    slug: "applied-mathematics",
    topics: [
      { ne: "गणितका आधारभूत क्रिया, भिन्न, दशमलव, प्रतिशत, अनुपात र समानुपात", en: "Basic Mathematical Operations, Fractions, Decimals, Percentage, Ratio & Proportion", slug: "basic-mathematical-operations-fractions-decimals-percentage-ratio-proportion" },
      { ne: "ऐकिक नियम, नाफा र नोक्सान, कर र कमिसन, साधारण र चक्रीय ब्याज", en: "Unitary Method, Profit & Loss, Tax & Commission, Simple & Compound Interest", slug: "unitary-method-profit-loss-tax-commission-simple-compound-interest" },
      { ne: "औसत/मध्यक (Average/Mean), मध्यिका (Median), बहुलक/रीत (Mode), सम्भाव्यता (Probability) र तथ्याङ्क (Data) विश्लेषण", en: "Average/Mean, Median, Mode, Probability & Data Analysis", slug: "average-mean-median-mode-probability-data-analysis" },
    ],
  },
  {
    numberNe: "१०",
    numberEn: 10,
    titleNe: "भाषा सक्षमता परीक्षण (अङ्ग्रेजी र नेपाली)",
    titleEn: "Language Competency Test (English & Nepali)",
    marksNe: "१० अङ्क",
    slug: "language-competency-test-english-nepali",
    topics: [
      { ne: "English Grammar and Vocabulary (5 Marks) — Parts of speech (nouns, pronouns, adjectives, verbs, adverbs, prepositions, conjunctions, interjections); sentence structure, clauses, tense, voice, subject-verb agreement; vocabulary: word meanings, synonyms, antonyms and derivatives", en: "English Grammar and Vocabulary (5 Marks)", slug: "english-grammar-and-vocabulary-5-marks" },
      { ne: "नेपाली व्याकरण र शब्दभण्डार (५ अंक) — शुद्ध लेखन (वर्णविन्यास), पदसङ्गति, पदवर्ग, धातु, क्रिया, काल र पक्ष, कारक, विभक्ति, वाच्य, वाक्य संरचना, शब्दनिर्माण, पर्यायवाची/विपरीतार्थक शब्द, उखान टुक्का", en: "Nepali Grammar and Vocabulary (5 Marks)", slug: "nepali-grammar-and-vocabulary-5-marks" },
    ],
    note: "द्रष्टव्यः भाषा सक्षमता परीक्षण (अङ्ग्रेजी र नेपाली) का प्रश्नहरूको प्रकृति र स्तर दशम कक्षासम्म शिक्षित कुनै पनि उम्मेदवारले कुनै विशेष अध्ययन बिना नै उत्तर दिन सक्ने किसिमको हुनेछ।",
  },
];

/** Matches a DB subject/chapter name like "1. Geography, Population & Environment" back to its syllabus chapter, by leading number. */
export function findSyllabusChapterByName(nameEn: string): SyllabusChapter | undefined {
  const match = nameEn.match(/^(\d+)\./);
  if (!match) return undefined;
  return PRETEST_SYLLABUS.find((c) => c.numberEn === Number(match[1]));
}

export function findSyllabusChapterBySlug(slug: string): SyllabusChapter | undefined {
  return PRETEST_SYLLABUS.find((c) => c.slug === slug);
}
