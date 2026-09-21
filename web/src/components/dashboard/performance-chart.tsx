"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function PerformanceChart({ data }: { data: { day: string; score: number }[] }) {
  const average = Math.round(data.reduce((sum, d) => sum + d.score, 0) / data.length);

  return (
    <div className="w-full">
      <div className="h-48 w-full sm:h-60">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="performance-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-sindoor)" stopOpacity={0.32} />
              <stop offset="100%" stopColor="var(--color-sindoor)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 6" />
          <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} minTickGap={56} />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 50, 100]}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
            width={28}
          />
          <Tooltip
            formatter={(value) => [`${value}%`, "Score"]}
            contentStyle={{
              borderRadius: 10,
              borderColor: "var(--border)",
              fontSize: 12,
              background: "var(--card)",
              boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
            }}
            labelStyle={{ fontWeight: 600, marginBottom: 2 }}
            cursor={{ stroke: "var(--color-sindoor)", strokeWidth: 1, strokeDasharray: "4 4" }}
          />
          <Area
            type="monotone"
            dataKey="score"
            stroke="var(--color-sindoor)"
            strokeWidth={2.5}
            fill="url(#performance-fill)"
            dot={{ r: 3, fill: "var(--color-sindoor)", strokeWidth: 0 }}
            activeDot={{ r: 6, fill: "var(--color-sindoor)", stroke: "var(--card)", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
      </div>
      <p className="mt-2 text-right text-xs text-muted-foreground">Average: {average}%</p>
    </div>
  );
}
