import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Card } from "@/components/ui/card";

// This is the exact, real Loksewa Aayog syllabus document for this
// exam (नायब सुब्बा / level 5, सङ्गठित संस्था पूर्वयोग्यता परीक्षा — सामान्य
// अध्ययन, सार्वजनिक व्यवस्थापन तथा आधारभूत सक्षमता परीक्षण). The user wants
// this reference view to show every numbered chapter/sub-point exactly
// as printed, on one page, without waiting on the CMS taxonomy (which
// evolves as content gets authored/merged) — so it's hardcoded here
// rather than rendered from the categories/subjects/topics tables.
// The CSV import taxonomy stays the source of truth for actual
// practice sets; this page is a static reference alongside it.
const SYLLABUS = [
  {
    numberNe: "१",
    titleNe: "भूगोल, जनसंख्या र वातावरण",
    marksNe: "१० अङ्क",
    topics: [
      "विश्वको भूगोल : भौतिक, सामाजिक र आर्थिक भूगोल",
      "नेपालको भूगोल: धरातलीय स्वरूप, हावापानी र प्राकृतिक स्रोत",
      "जनसंख्या र बसोबास: जनसंख्या, बसाइसराइ, शहरीकरण र जनसांख्यिक लाभांश",
      "जैविक विविधता, दिगो विकास, जलवायु परिवर्तन र वातावरणीय व्यवस्थापन",
    ],
  },
  {
    numberNe: "२",
    titleNe: "इतिहास, संस्कृति र सामाजिक व्यवस्था",
    marksNe: "१० अङ्क",
    topics: [
      "विश्वका प्रमुख ऐतिहासिक घटना",
      "नेपालको इतिहास : प्राचीन कालदेखि आधुनिक कालसम्मको सामाजिक-आर्थिक, राजनीतिक र प्रशासनिक विकासक्रम",
      "नेपालको सामाजिक-सांस्कृतिक विविधताः जातजाति, भाषा, धर्म, रीतिरिवाज, परम्परा, कला, साहित्य र राष्ट्रिय पहिचान",
    ],
  },
  {
    numberNe: "३",
    titleNe: "नेपालको आर्थिक विकास",
    marksNe: "१० अङ्क",
    topics: [
      "कुल गार्हस्थ्य उत्पादन (GDP), राष्ट्रिय आय, मुद्रास्फीति, शोधनान्तर स्थिति (BOP), विप्रेषण (Remittance), वैदेशिक लगानी र वैदेशिक सहायता सम्बन्धी सामान्य जानकारी",
      "योजनाबद्ध विकास: वर्तमान आवधिक योजनाको सोच, लक्ष्य, रणनीति र अनुगमन संयन्त्र",
      "क्षेत्रगत विकास : कृषि, उद्योग, व्यापार, पर्यटन, यातायात, ऊर्जा, शिक्षा, स्वास्थ्य र सूचना तथा सञ्चार प्रविधि",
      "वित्तीय र मौद्रिक नीतिको आधारभूत जानकारी",
      "आर्थिक विकासमा सहकारीको भूमिका",
    ],
  },
  {
    numberNe: "४",
    titleNe: "संविधान र शासन व्यवस्था",
    marksNe: "१० अङ्क",
    topics: [
      "कानूनको अर्थ, स्रोत र महत्त्व",
      "नेपालको संवैधानिक विकासक्रम",
      "नेपालको संविधानः मौलिक विशेषता, भाग १ देखि ५ सम्म, संवैधानिक निकाय र अनुसूची",
      "सङ्घीय शासन प्रणाली: सङ्घ, प्रदेश र स्थानीय सरकारको भूमिका",
      "लोकतन्त्र, कानूनको शासन, मानव अधिकार, निर्वाचन प्रणाली, वालिग मताधिकार र सार्वजनिक जवाफदेहिता",
    ],
  },
  {
    numberNe: "५",
    titleNe: "अन्तर्राष्ट्रिय सम्बन्ध र अन्तर्राष्ट्रिय संघ संस्थाहरू",
    marksNe: "१० अङ्क",
    topics: [
      "नेपालको द्विपक्षीय सम्बन्ध : सार्क (SAARC) मुलुक, चीन, अमेरिका, बेलायत, रुस, फ्रान्स र जापान",
      "संयुक्त राष्ट्र संघ: उद्देश्य, अङ्ग, विशिष्टीकृत निकाय र नेपालको सहभागिता",
      "क्षेत्रीय संगठनः सार्क (SAARC), बिमस्टेक (BIMSTEC), आसियान (ASEAN), युरोपेली संघ (EU)",
      "अन्तर्राष्ट्रिय वित्तीय संस्थाः विश्व बैंक, अन्तर्राष्ट्रिय मुद्रा कोष (IMF), एसियाली विकास बैंक (ADB), एसियाली पूर्वाधार लगानी बैंक (AIIB)",
      "क्षेत्रीय र विश्वव्यापी व्यापारिक व्यवस्थाः विश्व व्यापार संगठन (WTO) र साफ्टा (SAFTA)",
    ],
  },
  {
    numberNe: "६",
    titleNe: "विज्ञान, प्रविधि, जनस्वास्थ्य र समसामयिक विषय",
    marksNe: "१० अङ्क",
    topics: [
      "नापका प्रणाली र एकाइ तथा तिनको व्यावहारिक प्रयोग",
      "दैनिक जीवनमा प्रभाव पार्ने वैज्ञानिक आविष्कार र प्राविधिक विकास",
      "कम्प्युटर एप्लिकेसन, सूचना तथा सञ्चार प्रविधि (ICT), डिजिटल सेवा, आधारभूत साइबर सुरक्षा सचेतना, डाटा गोपनीयता (Data Privacy), कृत्रिम बुद्धिमता (AI) र सामाजिक सञ्जाल नैतिकता",
      "जनस्वास्थ्यः रोग, पोषण, सरसफाइ, खोप र स्वास्थ्य",
      "सार्वजनिक महत्वका समसामयिक राष्ट्रिय तथा अन्तर्राष्ट्रिय घटना",
    ],
  },
  {
    numberNe: "७",
    titleNe: "कार्यालय र सार्वजनिक व्यवस्थापन",
    marksNe: "१० अङ्क",
    topics: [
      "कार्यालयको कार्य र लेआउट (Layout)",
      "कार्यालय कार्यविधिः परिपत्र, आदेश, पत्रव्यवहार, प्रतिवेदन, दर्ता, चलानी, फाइलिङ र अभिलेख व्यवस्थापन",
      "कार्यालयमा सञ्चारको महत्व, ई-गभर्नेन्स र डिजिटल कार्यालय प्रणालीको परिचय",
      "व्यवस्थापनका सिद्धान्तः योजना, संगठन, जनशक्ति व्यवस्थापन, निर्देशन, समन्वय र नियन्त्रण",
      "निर्णय प्रक्रिया, सुपरीवेक्षण, उत्प्रेरणा र नेतृत्वको सामान्य परिचय",
      "सार्वजनिक सेवा प्रवाहका संयन्त्र, नागरिक बडापत्र र गुनासो व्यवस्थापन",
      "व्यावसायिक कर्तव्य, अनुशासन, नैतिकता र सेवामुखी व्यवहार",
    ],
  },
  {
    numberNe: "८",
    titleNe: "सार्वजनिक संस्था सम्बन्धी ज्ञान",
    marksNe: "१० अङ्क",
    topics: [
      "सार्वजनिक संस्थाः अवधारणा, विकासक्रम, उद्देश्य, महत्व र राष्ट्रिय अर्थतन्त्र एवं सेवा प्रवाहमा यिनको भूमिका",
      "नेपालमा सार्वजनिक संस्थानको वर्गीकरण र वर्तमान अवस्था",
      "संस्थागत सुशासन (Corporate Governance), पारदर्शिता र संस्थागत सामाजिक उत्तरदायित्व (CSR)",
      "निजीकरण, सार्वजनिक-निजी साझेदारी (PPP) र विश्वव्यापीकरण",
      "मानव संसाधन व्यवस्थापनः भर्ना र कार्यसम्पादन मूल्याङ्कनका आधार",
      "वित्तीय व्यवस्थापनः संस्थागत बजेट, लेखा र लेखापरीक्षण प्रणाली",
      "सार्वजनिक खरिदको आधारभूत अवधारणा र वित्तीय अनुशासन",
    ],
  },
  {
    numberNe: "९",
    titleNe: "व्यावहारिक गणित",
    marksNe: "१० अङ्क",
    topics: [
      "गणितका आधारभूत क्रिया, भिन्न, दशमलव, प्रतिशत, अनुपात र समानुपात",
      "ऐकिक नियम, नाफा र नोक्सान, कर र कमिसन, साधारण र चक्रीय ब्याज",
      "औसत/मध्यक (Average/Mean), मध्यिका (Median), बहुलक/रीत (Mode), सम्भाव्यता (Probability) र तथ्याङ्क (Data) विश्लेषण",
    ],
  },
  {
    numberNe: "१०",
    titleNe: "भाषा सक्षमता परीक्षण (अङ्ग्रेजी र नेपाली)",
    marksNe: "१० अङ्क",
    topics: [
      "English Grammar and Vocabulary (5 Marks) — Parts of speech (nouns, pronouns, adjectives, verbs, adverbs, prepositions, conjunctions, interjections); sentence structure, clauses, tense, voice, subject-verb agreement; vocabulary: word meanings, synonyms, antonyms and derivatives",
      "नेपाली व्याकरण र शब्दभण्डार (५ अंक) — शुद्ध लेखन (वर्णविन्यास), पदसङ्गति, पदवर्ग, धातु, क्रिया, काल र पक्ष, कारक, विभक्ति, वाच्य, वाक्य संरचना, शब्दनिर्माण, पर्यायवाची/विपरीतार्थक शब्द, उखान टुक्का",
    ],
    note: "द्रष्टव्यः भाषा सक्षमता परीक्षण (अङ्ग्रेजी र नेपाली) का प्रश्नहरूको प्रकृति र स्तर दशम कक्षासम्म शिक्षित कुनै पनि उम्मेदवारले कुनै विशेष अध्ययन बिना नै उत्तर दिन सक्ने किसिमको हुनेछ।",
  },
];

export default function SyllabusPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          href="/app/exams/sangathit-sanstha-pretest/pretest"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> Back
        </Link>
        <h1 className="lang-ne font-headline text-2xl font-semibold sm:text-3xl">पूर्ण पाठ्यक्रम</h1>
        <p className="lang-ne mt-1 text-sm text-muted-foreground">
          सामान्य अध्ययन, सार्वजनिक व्यवस्थापन तथा आधारभूत सक्षमता परीक्षण — नायब सुब्बा वा सो सरह वा पाँचौं तह वा सो सरह पद
        </p>
        <p className="lang-ne text-sm text-muted-foreground">(५० बहुवैकल्पिक प्रश्न × २ अङ्क = १०० अङ्क)</p>
      </div>

      <div className="space-y-4">
        {SYLLABUS.map((chapter) => (
          <Card key={chapter.numberNe} className="p-5">
            <h2 className="lang-ne font-headline text-lg font-semibold">
              {chapter.numberNe}. {chapter.titleNe} ({chapter.marksNe})
            </h2>
            <ol className="mt-3 space-y-2">
              {chapter.topics.map((topic, i) => (
                <li key={i} className="lang-ne flex gap-2 text-sm">
                  <span className="shrink-0 text-muted-foreground">
                    {chapter.numberNe}.{["१", "२", "३", "४", "५", "६", "७"][i]}
                  </span>
                  <span>{topic}</span>
                </li>
              ))}
            </ol>
            {chapter.note && (
              <p className="lang-ne mt-3 rounded-lg bg-muted p-3 text-xs text-muted-foreground">{chapter.note}</p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
