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
  sm: { box: "h-7 w-7", px: 28, text: "text-[17px]" },
  md: { box: "h-8 w-8", px: 32, text: "text-[19px]" },
  lg: { box: "h-10 w-10", px: 40, text: "text-2xl" },
};

/**
 * Fitted Eleehia brand mark and wordmark.
 * Removes boxy container chrome so the logo icon sits flush and optically balanced.
 */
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
      className={cn(
        "inline-flex items-center gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E] focus-visible:ring-offset-2 rounded-md",
        className
      )}
    >
      <span
        className={cn(
          "relative shrink-0 overflow-hidden",
          dims.box
        )}
      >
        <Image
          src="/images/eleehia-logo.png"
          alt="Eleehia"
          width={dims.px}
          height={dims.px}
          className="h-full w-full object-contain scale-[1.18]"
          priority
        />
      </span>
      <span className="flex flex-col">
        <span
          className={cn(
            "font-editorial font-semibold tracking-tight text-slate-950 leading-none",
            dims.text
          )}
        >
          Eleehia
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[11px] font-normal text-slate-500">
            Access and understand your health
          </span>
        )}
      </span>
    </Link>
  );
}
