import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utilities/format";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-[-0.005em]",
  {
    variants: {
      variant: {
        default: "border-[#C6DFD2] bg-[#EAF3EE] text-[#1D4E38]",
        secondary: "border-slate-200/90 bg-[#F4F6F3] text-slate-700",
        info: "border-slate-200 bg-slate-50 text-slate-700",
        warning: "border-amber-200/90 bg-amber-50/70 text-amber-900",
        destructive: "border-rose-200/90 bg-rose-50/80 text-rose-900",
        ai: "border-[#C6DFD2] bg-[#EAF3EE]/80 text-[#1D4E38]",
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
