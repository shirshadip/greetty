import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppFooter } from "@/components/app-footer";
import { AppHeader } from "@/components/app-header";
import { LEGAL_EFFECTIVE_DATE, SITE_NAME } from "@/lib/site-config";

export interface LegalSectionItem {
  id: string;
  title: string;
  content: React.ReactNode;
}

interface LegalPageShellProps {
  title: string;
  subtitle: string;
  currentPath: "/privacy" | "/terms";
  notice?: React.ReactNode;
  sections: LegalSectionItem[];
}

export function LegalPageShell({
  title,
  subtitle,
  currentPath,
  notice,
  sections,
}: LegalPageShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppHeader />

      <main className="flex-1">
        <section className="border-b border-border/70 bg-gradient-to-b from-[#FFF9F4] via-background to-background">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 md:py-16">
            <Link
              href="/"
              className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Back to {SITE_NAME}
            </Link>

            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                Legal · Effective {LEGAL_EFFECTIVE_DATE}
              </p>
              <h1 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                {title}
              </h1>
              <p className="text-base leading-relaxed text-muted-foreground">
                {subtitle}
              </p>
            </div>

            {notice && (
              <div className="mt-6 max-w-3xl rounded-2xl border border-primary/20 bg-accent/50 px-4 py-3 text-xs leading-relaxed text-foreground">
                {notice}
              </div>
            )}
          </div>
        </section>

        <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[220px_1fr] lg:gap-12">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <nav aria-label="On this page" className="space-y-3">
              <p className="text-xs font-semibold tracking-wider text-foreground uppercase">
                Contents
              </p>
              <ol className="space-y-1.5 border-l border-border pl-3 text-xs text-muted-foreground">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block py-0.5 leading-snug transition-colors hover:text-foreground"
                    >
                      {index + 1}. {section.title}
                    </a>
                  </li>
                ))}
              </ol>

              <div className="border-t border-border pt-3 text-xs text-muted-foreground">
                {currentPath === "/privacy" ? (
                  <Link
                    href="/terms"
                    className="font-medium text-primary hover:underline"
                  >
                    Read Terms of Service
                  </Link>
                ) : (
                  <Link
                    href="/privacy"
                    className="font-medium text-primary hover:underline"
                  >
                    Read Privacy Policy
                  </Link>
                )}
              </div>
            </nav>
          </aside>

          <article className="min-w-0 space-y-10">
            {sections.map((section, index) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-24 space-y-3"
              >
                <h2 className="font-[family-name:var(--font-fraunces)] text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  <span className="mr-2 font-mono text-sm font-medium text-primary">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {section.title}
                </h2>
                <div className="space-y-3 text-sm leading-7 text-muted-foreground sm:text-[15px]">
                  {section.content}
                </div>
              </section>
            ))}
          </article>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
