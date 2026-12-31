import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  className?: string;
  showWordmark?: boolean;
}

export function BrandLogo({
  href = "/",
  className,
  showWordmark = true,
}: BrandLogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5 group", className)}>
      <span className="relative flex size-8 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/15 transition-transform duration-200 group-hover:-rotate-3">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-primary"
        >
          {/* Back right panel */}
          <path
            d="M12 5.2L19.5 3.6C20.05 3.48 20.5 3.9 20.5 4.46V17.64C20.5 18.08 20.2 18.46 19.77 18.55L12 20.2V5.2Z"
            fill="currentColor"
            fillOpacity="0.28"
          />
          {/* Front folded cover */}
          <path
            d="M12 5.2L4.23 3.55C3.8 3.46 3.5 3.84 3.5 4.28V17.46C3.5 17.9 3.8 18.28 4.23 18.37L12 20.2V5.2Z"
            fill="currentColor"
          />
          {/* Fold crease highlight */}
          <path d="M12 5.2V20.2" stroke="white" strokeOpacity="0.65" strokeWidth="1" />
        </svg>
      </span>
      {showWordmark && (
        <span className="font-[family-name:var(--font-fraunces)] text-xl font-semibold tracking-tight text-foreground">
          Greetty
        </span>
      )}
    </span>
  );

  if (!href) return content;
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {content}
    </Link>
  );
}
