"use client";

import * as React from "react";
import Image from "next/image";
import { BookOpen, CheckCircle2, Clock } from "lucide-react";
import type { EducationArticle } from "@/modules/education/service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function EducationHub({ articles }: { articles: EducationArticle[] }) {
  const categories = ["All", ...Array.from(new Set(articles.map((a) => a.category)))];
  const [selectedCategory, setSelectedCategory] = React.useState("All");

  const visible =
    selectedCategory === "All"
      ? articles
      : articles.filter((a) => a.category === selectedCategory);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <Button
            key={cat}
            size="sm"
            variant={selectedCategory === cat ? "default" : "outline"}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {visible.map((article) => (
          <Card key={article.id} className="overflow-hidden flex flex-col">
            <div className="relative h-48 w-full bg-slate-100">
              <Image
                src={article.imageUrl}
                alt={article.title}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
              <div className="absolute left-3 top-3">
                <Badge variant="default" className="bg-white/95">
                  {article.category}
                </Badge>
              </div>
            </div>
            <CardHeader>
              <CardTitle>{article.title}</CardTitle>
              <CardDescription>{article.summary}</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between space-y-4">
              <ul className="space-y-2 text-xs text-slate-700">
                {article.keyTakeaways.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
                  Reviewed by {article.reviewedBy}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {article.readTimeMinutes} min read
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
