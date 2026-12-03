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
 * Lightweight, responsive SVG/CSS institutional analytics card.
 * Avoids fragile third-party charting dependencies while remaining crisp
 * across desktop, tablet, and mobile screens.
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
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-emerald-600" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {metrics.map((m) => (
          <div key={m.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">{m.label}</span>
              <span className="font-bold text-slate-900">
                {m.value}
                {m.unit ? ` ${m.unit}` : ""}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all"
                style={{ width: `${Math.min(100, Math.max(4, m.percent))}%` }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
