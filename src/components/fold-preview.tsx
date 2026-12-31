import type { FoldType } from "@/types/card";
import { cn } from "@/lib/utils";

interface FoldPreviewProps {
  fold: FoldType;
  className?: string;
  accent?: string;
}

/**
 * Clean geometric miniature of each foldable card format.
 */
export function FoldPreview({
  fold,
  className,
  accent = "#E8506A",
}: FoldPreviewProps) {
  return (
    <svg
      viewBox="0 0 88 52"
      fill="none"
      aria-hidden="true"
      className={cn("h-12 w-20 shrink-0", className)}
    >
      {fold === "single" && (
        <g>
          <rect
            x="24"
            y="6"
            width="40"
            height="40"
            rx="4"
            fill="#FFFFFF"
            stroke="#DFD7CC"
            strokeWidth="1.5"
          />
          <rect x="30" y="13" width="28" height="14" rx="2" fill={accent} fillOpacity="0.18" />
          <line x1="32" y1="33" x2="56" y2="33" stroke="#C9BFAF" strokeWidth="2" strokeLinecap="round" />
          <line x1="36" y1="38" x2="52" y2="38" stroke="#DDD5C9" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {fold === "bifold" && (
        <g>
          {/* Left inside panel */}
          <path
            d="M16 9L44 6V43L16 46V9Z"
            fill="#FAF7F2"
            stroke="#DFD7CC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Right front-facing panel */}
          <path
            d="M44 6L72 9V46L44 43V6Z"
            fill="#FFFFFF"
            stroke="#DFD7CC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Crease line */}
          <line x1="44" y1="6" x2="44" y2="43" stroke={accent} strokeOpacity="0.55" strokeDasharray="2.5 2.5" strokeWidth="1.2" />
          <rect x="49" y="15" width="17" height="10" rx="1.5" fill={accent} fillOpacity="0.22" />
          <line x1="23" y1="22" x2="37" y2="20.5" stroke="#CFC5B7" strokeWidth="2" strokeLinecap="round" />
          <line x1="23" y1="28" x2="35" y2="26.7" stroke="#DDD5C9" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {fold === "trifold" && (
        <g>
          <path
            d="M10 10L32 6V42L10 46V10Z"
            fill="#F6F1EA"
            stroke="#DFD7CC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M32 6L56 10V46L32 42V6Z"
            fill="#FFFFFF"
            stroke="#DFD7CC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M56 10L78 6V42L56 46V10Z"
            fill="#FAF7F2"
            stroke="#DFD7CC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <line x1="32" y1="6" x2="32" y2="42" stroke={accent} strokeOpacity="0.55" strokeDasharray="2.5 2.5" strokeWidth="1.1" />
          <line x1="56" y1="10" x2="56" y2="46" stroke={accent} strokeOpacity="0.55" strokeDasharray="2.5 2.5" strokeWidth="1.1" />
          <rect x="37" y="17" width="14" height="11" rx="1.5" fill={accent} fillOpacity="0.22" />
        </g>
      )}

      {fold === "gatefold" && (
        <g>
          {/* Centre panel */}
          <rect
            x="24"
            y="8"
            width="40"
            height="36"
            rx="2"
            fill="#FFFFFF"
            stroke="#DFD7CC"
            strokeWidth="1.5"
          />
          {/* Left door */}
          <path
            d="M24 8L10 12V48L24 44V8Z"
            fill="#FBF3F5"
            stroke="#DFD7CC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Right door */}
          <path
            d="M64 8L78 12V48L64 44V8Z"
            fill="#FBF3F5"
            stroke="#DFD7CC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="44" cy="24" r="6" fill={accent} fillOpacity="0.22" />
          <line x1="24" y1="8" x2="24" y2="44" stroke={accent} strokeOpacity="0.5" strokeDasharray="2.5 2.5" strokeWidth="1.1" />
          <line x1="64" y1="8" x2="64" y2="44" stroke={accent} strokeOpacity="0.5" strokeDasharray="2.5 2.5" strokeWidth="1.1" />
        </g>
      )}

      {fold === "accordion" && (
        <g>
          <path
            d="M8 12L26 7V41L8 46V12Z"
            fill="#FFFFFF"
            stroke="#DFD7CC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M26 7L44 12V46L26 41V7Z"
            fill="#F6F1EA"
            stroke="#DFD7CC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M44 12L62 7V41L44 46V12Z"
            fill="#FFFFFF"
            stroke="#DFD7CC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M62 7L80 12V46L62 41V7Z"
            fill="#FBF3F5"
            stroke="#DFD7CC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="66" y="18" width="10" height="8" rx="1.2" fill={accent} fillOpacity="0.24" />
        </g>
      )}
    </svg>
  );
}
