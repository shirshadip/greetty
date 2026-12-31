import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { AlertTriangle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { isClerkConfigured } from "@/lib/auth";

function ClerkSetupNotice() {
  return (
    <div className="w-full max-w-md space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
      <div className="flex items-center gap-2 font-semibold">
        <AlertTriangle className="size-4 text-amber-600" />
        Clerk keys required
      </div>
      <p className="text-xs leading-relaxed opacity-90">
        Copy <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.example</code> to{" "}
        <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.local</code>, add your Clerk API keys, enable usernames and OAuth providers (Google, Facebook, GitHub) in Clerk Dashboard, then restart the dev server.
      </p>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <AuthShell
      title="Create your Greetty account"
      subtitle="Pick a username so friends can find you and share cards."
    >
      <Suspense fallback={<div className="h-96 w-full max-w-sm animate-pulse rounded-2xl bg-secondary" />}>
        {isClerkConfigured() ? (
          <SignUp
            path="/sign-up"
            routing="path"
            signInUrl="/sign-in"
            fallbackRedirectUrl="/dashboard"
          />
        ) : (
          <ClerkSetupNotice />
        )}
      </Suspense>
    </AuthShell>
  );
}
