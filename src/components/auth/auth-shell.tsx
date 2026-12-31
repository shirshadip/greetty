import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { FoldPreview } from "@/components/fold-preview";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left warm studio showcase */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-gradient-to-br from-[#FFF4EE] via-[#FAF6F0] to-[#F7E8EC] p-12 lg:flex">
        <div className="pointer-events-none absolute inset-0 craft-grid opacity-55" />
        <div className="relative z-10">
          <BrandLogo />
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <span className="inline-flex items-center rounded-full border border-primary/20 bg-white/80 px-3 py-1 text-xs font-medium text-primary">
            Animated &amp; foldable stationery
          </span>
          <h1 className="font-[family-name:var(--font-fraunces)] text-4xl leading-[1.1] font-semibold tracking-tight text-foreground">
            Cards that open, move, and feel handmade.
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            Design bi-fold, tri-fold, gate-fold, and accordion cards with expressive typography, motion effects, and realistic 3D folding previews.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            {(["bifold", "trifold", "gatefold"] as const).map((fold) => (
              <div
                key={fold}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border/80 bg-white/85 p-3 paper-shadow"
              >
                <FoldPreview fold={fold} className="h-9 w-16" />
                <span className="text-[11px] font-medium text-muted-foreground capitalize">
                  {fold === "bifold"
                    ? "Bi-fold"
                    : fold === "trifold"
                      ? "Tri-fold"
                      : "Gate-fold"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-muted-foreground">
          Sign in with Google, Facebook, GitHub, or email and choose your unique username.
        </p>
      </aside>

      {/* Right Clerk auth card */}
      <main className="flex flex-col items-center justify-center px-4 py-12 sm:px-8">
        <div className="mb-6 lg:hidden">
          <BrandLogo />
        </div>
        <div className="mb-6 max-w-sm text-center">
          <h2 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
        </div>
        {children}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          By continuing, you agree to Greetty&apos;s{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
            Privacy Policy
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
