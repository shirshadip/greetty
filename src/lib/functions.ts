import "server-only";
import { functionBaseUrl } from "@neon/env";

/**
 * Resolves the branch-scoped URL for a deployed Neon Function declared in neon.ts
 * using `@neon/env`'s `functionBaseUrl(slug)`.
 */
export function getHelloFunctionUrl(): string {
  return functionBaseUrl("hello");
}

export async function invokeHelloFunction(): Promise<{
  ok: boolean;
  status: number;
  url: string;
  body: string;
}> {
  const url = getHelloFunctionUrl();
  const res = await fetch(url, { cache: "no-store" });
  const body = await res.text();
  return {
    ok: res.ok,
    status: res.status,
    url,
    body,
  };
}
