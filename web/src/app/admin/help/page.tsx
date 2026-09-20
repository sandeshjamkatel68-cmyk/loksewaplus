"use client";

import { Mail, MessageCircleQuestion, ShieldAlert, UploadCloud } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { useT } from "@/lib/i18n/language-context";

const FAQ = [
  {
    icon: UploadCloud,
    q: { en: "How do I bulk-import questions?", ne: "प्रश्नहरू कसरी बल्क-आयात गर्ने?" },
    a: {
      en: "Go to Questions → Import CSV. Download the template for the exact column format, map your file's columns on step 2, fix any rows flagged in the validation step, then commit. Imported rows land with whichever status your CSV specifies.",
      ne: "प्रश्नहरू → CSV आयात गर्नुहोस्मा जानुहोस्। सही कोलम ढाँचाको लागि टेम्प्लेट डाउनलोड गर्नुहोस्, चरण २ मा आफ्नो फाइलका कोलमहरू म्याप गर्नुहोस्, प्रमाणीकरण चरणमा चिन्ह लगाइएका पङ्क्तिहरू ठीक गर्नुहोस्, अनि कमिट गर्नुहोस्।",
    },
  },
  {
    icon: ShieldAlert,
    q: { en: "Who can publish a question?", ne: "प्रश्न कसले प्रकाशित गर्न सक्छ?" },
    a: {
      en: "Staff can create and edit drafts, but only a reviewer or admin can move a question to Published. Every question also needs both English and Nepali text (and every option) filled in before it's eligible.",
      ne: "स्टाफले ड्राफ्ट बनाउन र सम्पादन गर्न सक्छन्, तर समीक्षक वा एडमिनले मात्र प्रश्नलाई प्रकाशित अवस्थामा सार्न सक्छन्। हरेक प्रश्नमा अंग्रेजी र नेपाली दुवै पाठ (र हरेक विकल्प) भरिएको हुनुपर्छ।",
    },
  },
  {
    icon: MessageCircleQuestion,
    q: { en: "A student reported a wrong answer or typo. What do I do?", ne: "कुनै विद्यार्थीले गलत उत्तर वा त्रुटि रिपोर्ट गर्यो। के गर्ने?" },
    a: {
      en: "Open the question from Questions, correct it, and re-submit for review if it was already published. Every edit and status change is recorded in Audit Logs so you can always see who changed what.",
      ne: "प्रश्नहरूबाट सो प्रश्न खोल्नुहोस्, सच्याउनुहोस्, र पहिले नै प्रकाशित भइसकेको भए पुनः समीक्षाको लागि पेश गर्नुहोस्। हरेक सम्पादन र स्थिति परिवर्तन लेखा परीक्षण लगमा रेकर्ड हुन्छ।",
    },
  },
];

export default function AdminHelpPage() {
  const { language } = useT();

  return (
    <AdminShell title="Help Center">
      <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-3">
          {FAQ.map(({ icon: Icon, q, a }) => (
            <Card key={q.en} className="p-5">
              <div className="mb-2 flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary-fg">
                  <Icon className="size-4.5" />
                </span>
                <p className={`pt-1.5 text-sm font-semibold ${language === "ne" ? "lang-ne" : ""}`}>
                  {q[language]}
                </p>
              </div>
              <p className={`ml-12 text-sm text-muted-foreground ${language === "ne" ? "lang-ne" : ""}`}>
                {a[language]}
              </p>
            </Card>
          ))}
        </div>

        <Card className="h-fit p-5">
          <div className="mb-2 flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-flag/10 text-flag-fg">
              <Mail className="size-4.5" />
            </span>
            <p className="text-sm font-semibold">
              {language === "ne" ? "अझै मद्दत चाहियो?" : "Still need help?"}
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            {language === "ne"
              ? "प्राविधिक समस्या वा पहुँच अनुरोधका लागि प्लेटफर्म व्यवस्थापकलाई सम्पर्क गर्नुहोस्।"
              : "For technical issues or access requests, reach out to the platform administrator directly."}
          </p>
          <a href="mailto:support@loksewaplus.app" className="mt-3 inline-block text-sm font-medium text-secondary-fg">
            support@loksewaplus.app
          </a>
        </Card>
      </div>
    </AdminShell>
  );
}
