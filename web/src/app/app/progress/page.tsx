"use client";

import { useState } from "react";
import { Flame } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

function heatLevel(seed: number) {
  const v = (seed * 37) % 5;
  return v;
}

const levelClass = [
  "bg-muted",
  "bg-ink/20",
  "bg-ink/40",
  "bg-ink/70",
  "bg-ink",
];

export default function ProgressPage() {
  const [period, setPeriod] = useState("30");

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="font-headline text-2xl font-semibold sm:text-3xl">प्रगति विवरण</h1>

      <Tabs value={period} onValueChange={setPeriod}>
        <TabsList>
          <TabsTrigger value="7">7 days</TabsTrigger>
          <TabsTrigger value="30">30 days</TabsTrigger>
          <TabsTrigger value="90">3 months</TabsTrigger>
          <TabsTrigger value="all">All time</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card className="p-5">
        <h3 className="font-headline text-base font-semibold">Study Consistency (अध्ययन निरन्तरता)</h3>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-medium">
          <Flame className="size-3.5 text-flag" /> Longest streak: 21 days
        </p>
        <div className="mt-4 grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5 sm:grid-cols-[repeat(21,minmax(0,1fr))]">
          {Array.from({ length: 42 }, (_, i) => (
            <span key={i} className={cn("aspect-square rounded-sm", levelClass[heatLevel(i + 1)])} />
          ))}
        </div>
        <div className="mt-3 flex items-center justify-end gap-1 text-xs text-muted-foreground">
          Less
          {levelClass.map((c) => (
            <span key={c} className={cn("size-3 rounded-sm", c)} />
          ))}
          More
        </div>
      </Card>
    </div>
  );
}
