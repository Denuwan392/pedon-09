import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatTermLabel } from "@/lib/features";
import type { ContributionItem } from "@/lib/schemas";

interface WaterfallChartProps {
  intercept: number;
  prediction: number;
  contributions: ContributionItem[];
}

interface WaterfallDatum {
  name: string;
  rawTerm: string;
  base: number;
  value: number;
  cumulativeAfter: number;
  delta: number;
  type: "base" | "positive" | "negative" | "total";
}

export function WaterfallChart({
  intercept,
  prediction,
  contributions,
}: WaterfallChartProps) {
  const data = useMemo<WaterfallDatum[]>(() => {
    const sorted = [...contributions].sort(
      (a, b) => Math.abs(b.contribution) - Math.abs(a.contribution),
    );
    const rows: WaterfallDatum[] = [
      {
        name: "Base intercept",
        rawTerm: "intercept",
        base: 0,
        value: intercept,
        cumulativeAfter: intercept,
        delta: intercept,
        type: "base",
      },
    ];

    let running = intercept;
    for (const item of sorted) {
      const start = running;
      const end = running + item.contribution;
      running = end;
      rows.push({
        name: formatTermLabel(item.term),
        rawTerm: item.term,
        base: Math.min(start, end),
        value: Math.abs(item.contribution),
        cumulativeAfter: end,
        delta: item.contribution,
        type: item.contribution >= 0 ? "positive" : "negative",
      });
    }

    rows.push({
      name: "Final prediction",
      rawTerm: "prediction",
      base: 0,
      value: prediction,
      cumulativeAfter: prediction,
      delta: prediction,
      type: "total",
    });
    return rows;
  }, [intercept, prediction, contributions]);

  return (
    <div className="h-[420px] w-full" aria-label="Cumulative additive waterfall chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 20, left: 10, bottom: 95 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8e6dd" vertical={false} />
          <XAxis
            dataKey="name"
            angle={-35}
            textAnchor="end"
            interval={0}
            height={95}
            tick={{ fontSize: 11, fill: "#455048" }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#455048" }}
            tickFormatter={(v: number) => `${v.toFixed(1)}%`}
            label={{
              value: "Total carbon (% dry mass)",
              angle: -90,
              position: "insideLeft",
              style: { fontSize: 11, fill: "#556258" },
            }}
          />
          <ReferenceLine y={0} stroke="#b9b6aa" />
          <Tooltip
            formatter={(_val, _name, item) => {
              const d = item.payload as WaterfallDatum;
              if (d.type === "base") return [`${d.delta.toFixed(4)}%`, "Base intercept"];
              if (d.type === "total") return [`${d.delta.toFixed(4)}%`, "Final prediction"];
              const sign = d.delta >= 0 ? "+" : "";
              return [
                `${sign}${d.delta.toFixed(4)} pp (cumulative: ${d.cumulativeAfter.toFixed(4)}%)`,
                d.rawTerm,
              ];
            }}
            contentStyle={{
              backgroundColor: "#ffffff",
              borderColor: "#dcd9ce",
              borderRadius: "8px",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="base" stackId="waterfall" fill="transparent" isAnimationActive={false} />
          <Bar dataKey="value" stackId="waterfall" radius={[3, 3, 0, 0]} isAnimationActive={false}>
            {data.map((entry) => {
              const fill =
                entry.type === "base"
                  ? "#5f7e91"
                  : entry.type === "positive"
                    ? "#345e43"
                    : entry.type === "negative"
                      ? "#a76b46"
                      : "#1f2922";
              return <Cell key={entry.rawTerm} fill={fill} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
