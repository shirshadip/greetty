import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { BrandLogo } from "@/components/brand-logo";
import { SITE_NAME, getContactEmail } from "@/lib/site-config";

async function CopyrightLine() {
  await connection();
  const year = new Date().getFullYear();
  return (
    <span>
      © {year} {SITE_NAME}. All rights reserved.
    </span>
  );
}

export function AppFooter() {
  const contactEmail = getContactEmail();

  return (
    <footer className="border-t border-border/80 bg-card/60 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 text-xs text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col items-center gap-2 text-center md:items-start md:text-left">
          <BrandLogo showWordmark />
          <p className="max-w-xs leading-relaxed">
            An online greeting card design studio to create, customize, preview, and share foldable cards.
          </p>
        </div>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 md:justify-end"
        >
          <Link href="/templates" className="transition-colors hover:text-foreground">
            Templates
          </Link>
          <Link href="/dashboard" className="transition-colors hover:text-foreground">
            Dashboard
          </Link>
          <Link href="/shared" className="transition-colors hover:text-foreground">
            Shared with me
          </Link>
          <Link href="/privacy" className="transition-colors hover:text-foreground">
            Privacy Policy
          </Link>
          <Link href="/terms" className="transition-colors hover:text-foreground">
            Terms of Service
          </Link>
          {contactEmail && (
            <a
              href={`mailto:${contactEmail}`}
              className="transition-colors hover:text-foreground"
            >
              Contact
            </a>
          )}
        </nav>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-[11px] text-muted-foreground sm:flex-row sm:px-6">
          <Suspense fallback={<span>© {SITE_NAME}</span>}>
            <CopyrightLine />
          </Suspense>
          <span>Built for creative, private-by-default greeting cards.</span>
        </div>
      </div>
    </footer>
  );
}
