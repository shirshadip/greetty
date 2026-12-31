import "server-only";
import { parseEnv } from "@neon/env";
import config from "../../neon";

export const UPLOADS_BUCKET = "uploads";

/**
 * Per-service validated env helpers using @neon/env and neon.ts.
 * Scoped lazily so importing these modules during Next.js build never fails
 * if an unrelated service variable is absent.
 */
export function getPostgresEnv() {
  return parseEnv(config, ["DATABASE_URL", "DATABASE_URL_UNPOOLED"]).postgres;
}

export function getDatabaseName(): string {
  const { databaseUrl } = parseEnv(config, ["DATABASE_URL"]).postgres;
  const pathname = new URL(databaseUrl).pathname.replace(/^\/+/, "");
  return pathname || "neondb";
}

export function getNeonAuthEnv() {
  return parseEnv(config, ["NEON_AUTH_BASE_URL", "NEON_AUTH_JWKS_URL"]).auth;
}

export function getStorageEnv() {
  return parseEnv(config, [
    "AWS_ACCESS_KEY_ID",
    "AWS_SECRET_ACCESS_KEY",
    "AWS_ENDPOINT_URL_S3",
    "AWS_REGION",
  ]).storage;
}

export function getAiGatewayEnv() {
  return parseEnv(config, [
    "NEON_AI_GATEWAY_BASE_URL",
    "NEON_AI_GATEWAY_TOKEN",
  ]).aiGateway;
}

export function getRealtimeEnv() {
  return parseEnv(config, ["NEON_REALTIME_URL", "NEON_REALTIME_SECRET"])
    .realtime;
}

export function getNeonBranchInfo() {
  return {
    branch: process.env.NEON_BRANCH ?? null,
    branchId: process.env.NEON_BRANCH_ID ?? null,
    functionHostSuffix: process.env.NEON_FUNCTION_HOST_SUFFIX ?? null,
  };
}
