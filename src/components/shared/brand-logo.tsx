import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utilities/format";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { img: 28, text: "text-base" },
  md: { img: 34, text: "text-lg" },
  lg: { img: 42, text: "text-2xl" },
};

export function BrandLogo({
  href = "/",
  size = "md",
  showTagline = false,
  className,
}: BrandLogoProps) {
  const dims = SIZE_MAP[size];

  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <div className="relative flex shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-xs ring-1 ring-slate-200/80 transition-transform group-hover:scale-[1.02]">
        <Image
          src="/images/eleehia-logo.png"
          alt="Eleehia"
          width={dims.img}
          height={dims.img}
          className="object-contain"
          priority
        />
      </div>
      <div className="flex flex-col">
        <span
          className={cn(
            "font-bold tracking-tight text-slate-900 leading-none",
            dims.text
          )}
        >
          Eleehia
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[11px] font-medium text-slate-500">
            Access and understand your health
          </span>
        )}
      </div>
    </Link>
  );
}
