import { BarChart3 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface AnalyticsBarItem {
  label: string;
  value: number;
  unit?: string;
  percent: number;
}

/**
 * Editorial Clinical institutional metrics card.
 * Uses crisp hairline rows, tabular figures, and solid botanical forest bars
 * (zero decorative gradients or fragile charting dependencies).
 */
export function AnalyticsOverviewCard({
  title,
  description,
  metrics,
}: {
  title: string;
  description: string;
  metrics: AnalyticsBarItem[];
}) {
  return (
    <Card>
      <CardHeader className="border-b border-slate-100 pb-4">
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="divide-y divide-slate-100 pt-2">
        {metrics.map((m) => (
          <div key={m.label} className="space-y-2 py-3.5 first:pt-3 last:pb-1">
            <div className="flex items-baseline justify-between gap-4 text-xs">
              <span className="font-medium text-slate-700">{m.label}</span>
              <span className="clinical-mono tabular-nums font-semibold text-slate-950">
                {m.value}
                {m.unit ? ` ${m.unit}` : ""}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EDF1EC]">
              <div
                className="h-full rounded-full bg-[#2E6B4E] transition-[width] duration-300 ease-out"
                style={{ width: `${Math.min(100, Math.max(4, m.percent))}%` }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
