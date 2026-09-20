"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useT } from "@/lib/i18n/language-context";
import {
  BS_MONTH_NAMES_EN,
  BS_MONTH_NAMES_NE,
  BS_VERIFIED_MAX_YEAR,
  BS_VERIFIED_MIN_YEAR,
  convertBsToGregorian,
  convertGregorianToBs,
  formatBs,
  formatGregorian,
  formatWeekday,
  type ConversionResult,
} from "@/lib/calendar/convert";

function ResultPanel({ result, language }: { result: ConversionResult; language: "en" | "ne" }) {
  return (
    <div className="mt-4 rounded-lg bg-secondary/10 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-secondary-fg">
        {language === "ne" ? "परिणाम" : "Converted date"}
      </p>
      <p className="mt-1 text-lg font-semibold">
        {formatWeekday(result.weekday, language)}, {formatBs(result.bs, language)}
      </p>
      <p className="text-sm text-muted-foreground">{formatGregorian(result.gregorian)}</p>
      <div className="mt-3">
        <Badge variant={result.status === "verified" ? "success" : "warning"}>
          {result.status === "verified"
            ? language === "ne"
              ? "प्रमाणित"
              : "Verified"
            : language === "ne"
              ? "अनुमानित"
              : "Extrapolated"}
        </Badge>
        {result.status === "extrapolated" && (
          <p className="mt-1.5 text-xs text-muted-foreground">
            {language === "ne"
              ? `आधिकारिक बि.सं. पात्रो वि.सं. ${BS_VERIFIED_MIN_YEAR}-${BS_VERIFIED_MAX_YEAR} सम्म मात्र उपलब्ध छ। यो मिति गणितीय अनुमानमा आधारित हो, आधिकारिक होइन।`
              : `Official BS calendar data only covers ${BS_VERIFIED_MIN_YEAR}–${BS_VERIFIED_MAX_YEAR} BS. This date is a mathematical approximation, not an officially verified one.`}
          </p>
        )}
      </div>
    </div>
  );
}

export function DateConverterCard() {
  const { language } = useT();
  const monthNames = language === "ne" ? BS_MONTH_NAMES_NE : BS_MONTH_NAMES_EN;

  const [bsYear, setBsYear] = useState("2082");
  const [bsMonth, setBsMonth] = useState("1");
  const [bsDay, setBsDay] = useState("1");
  const [bsError, setBsError] = useState<string | null>(null);

  const [adYear, setAdYear] = useState(String(new Date().getFullYear()));
  const [adMonth, setAdMonth] = useState(String(new Date().getMonth() + 1));
  const [adDay, setAdDay] = useState(String(new Date().getDate()));
  const [adError, setAdError] = useState<string | null>(null);

  const bsResult = useMemo<ConversionResult | null>(() => {
    setBsError(null);
    const y = Number(bsYear), m = Number(bsMonth), d = Number(bsDay);
    if (!y || !m || !d) return null;
    try {
      return convertBsToGregorian(y, m, d);
    } catch {
      setBsError(language === "ne" ? "अमान्य मिति" : "Invalid date");
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bsYear, bsMonth, bsDay]);

  const adResult = useMemo<ConversionResult | null>(() => {
    setAdError(null);
    const y = Number(adYear), m = Number(adMonth), d = Number(adDay);
    if (!y || !m || !d) return null;
    try {
      return convertGregorianToBs(y, m, d);
    } catch {
      setAdError(language === "ne" ? "अमान्य मिति" : "Invalid date");
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adYear, adMonth, adDay]);

  return (
    <Card className="p-5">
      <CardHeader className="flex-row items-center gap-2.5 space-y-0 p-0 pb-3">
        <span className="flex size-9 items-center justify-center rounded-full bg-secondary/10 text-secondary-fg">
          <ArrowLeftRight className="size-4.5" />
        </span>
        <CardTitle>{language === "ne" ? "मिति रूपान्तरण" : "Date Converter"}</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Tabs defaultValue="bs-to-ad">
          <TabsList className="w-full">
            <TabsTrigger className="flex-1" value="bs-to-ad">
              {language === "ne" ? "वि.सं. → ई.सं." : "BS → AD"}
            </TabsTrigger>
            <TabsTrigger className="flex-1" value="ad-to-bs">
              {language === "ne" ? "ई.सं. → वि.सं." : "AD → BS"}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="bs-to-ad">
            <div className="grid grid-cols-3 gap-2">
              <Input
                type="number"
                inputMode="numeric"
                aria-label={language === "ne" ? "वर्ष" : "Year"}
                placeholder={language === "ne" ? "वर्ष" : "Year"}
                value={bsYear}
                onChange={(e) => setBsYear(e.target.value)}
              />
              <Select value={bsMonth} onValueChange={setBsMonth}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthNames.map((name, i) => (
                    <SelectItem key={name} value={String(i + 1)}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                inputMode="numeric"
                aria-label={language === "ne" ? "दिन" : "Day"}
                placeholder={language === "ne" ? "दिन" : "Day"}
                value={bsDay}
                onChange={(e) => setBsDay(e.target.value)}
              />
            </div>
            {bsError && <p className="mt-2 text-xs text-wrong-fg">{bsError}</p>}
            {bsResult && !bsError && <ResultPanel result={bsResult} language={language} />}
          </TabsContent>

          <TabsContent value="ad-to-bs">
            <div className="grid grid-cols-3 gap-2">
              <Input
                type="number"
                inputMode="numeric"
                aria-label={language === "ne" ? "वर्ष" : "Year"}
                placeholder={language === "ne" ? "वर्ष" : "Year"}
                value={adYear}
                onChange={(e) => setAdYear(e.target.value)}
              />
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={12}
                aria-label={language === "ne" ? "महिना" : "Month"}
                placeholder={language === "ne" ? "महिना" : "Month"}
                value={adMonth}
                onChange={(e) => setAdMonth(e.target.value)}
              />
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={31}
                aria-label={language === "ne" ? "दिन" : "Day"}
                placeholder={language === "ne" ? "दिन" : "Day"}
                value={adDay}
                onChange={(e) => setAdDay(e.target.value)}
              />
            </div>
            {adError && <p className="mt-2 text-xs text-wrong-fg">{adError}</p>}
            {adResult && !adError && <ResultPanel result={adResult} language={language} />}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
