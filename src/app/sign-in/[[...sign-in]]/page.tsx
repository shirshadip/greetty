import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";
import { AuthShell } from "@/components/auth/auth-shell";
import { isClerkConfigured } from "@/lib/auth";
import { AlertTriangle } from "lucide-react";

function ClerkSetupNotice() {
  return (
    <div className="w-full max-w-md space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
      <div className="flex items-center gap-2 font-semibold">
        <AlertTriangle className="size-4 text-amber-600" />
        Clerk keys required
      </div>
      <p className="text-xs leading-relaxed opacity-90">
        Copy <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.example</code> to{" "}
        <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.local</code>, add your{" "}
        <code className="font-mono">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{" "}
        <code className="font-mono">CLERK_SECRET_KEY</code>, enable Google, Facebook, GitHub, email + password, and usernames in Clerk Dashboard, then restart the dev server.
      </p>
    </div>
  );
}

export default function SignInPage() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to open your cards and keep creating."
    >
      <Suspense fallback={<div className="h-96 w-full max-w-sm animate-pulse rounded-2xl bg-secondary" />}>
        {isClerkConfigured() ? (
          <SignIn
            path="/sign-in"
            routing="path"
            signUpUrl="/sign-up"
            fallbackRedirectUrl="/dashboard"
          />
        ) : (
          <ClerkSetupNotice />
        )}
      </Suspense>
    </AuthShell>
  );
}
