import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utilities/format";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-[-0.005em]",
  {
    variants: {
      variant: {
        default: "border-emerald-200/90 bg-emerald-50/80 text-emerald-900",
        secondary: "border-slate-200 bg-slate-100/80 text-slate-700",
        info: "border-sky-200/90 bg-sky-50/80 text-sky-900",
        warning: "border-amber-200/90 bg-amber-50/80 text-amber-900",
        destructive: "border-rose-200/90 bg-rose-50/80 text-rose-900",
        ai: "border-teal-200/90 bg-teal-50/80 text-teal-900",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
