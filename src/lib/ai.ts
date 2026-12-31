import "server-only";
import { neon } from "@neon/ai-sdk-provider";
import { generateText } from "ai";
import { getAiGatewayEnv } from "@/lib/neon-env";

export interface GatewayModel {
  id: string;
  owned_by?: string;
  description?: string;
  enabled?: boolean;
  unavailable_reason?: string;
  recovery_url?: string;
  features?: {
    chat?: boolean;
    responses?: boolean;
    tool_call?: boolean;
    embeddings?: boolean;
    image_generation?: boolean;
    structured_output?: boolean;
  };
  expiration_date?: string | null;
}

export interface GatewayModelsResult {
  ok: boolean;
  status: number;
  models: GatewayModel[];
  enabledModels: GatewayModel[];
  unavailableReason: string | null;
  recoveryUrl: string | null;
}

/**
 * Lists models available on this branch's Neon AI Gateway (`/v1/models`) and
 * surfaces credit/billing lock reasons verbatim when no models are enabled.
 */
export async function listGatewayModels(): Promise<GatewayModelsResult> {
  const { baseUrl, apiKey } = getAiGatewayEnv();
  const res = await fetch(`${baseUrl}/v1/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: "no-store",
  });

  if (!res.ok) {
    let reason: string | null = null;
    let recoveryUrl: string | null = null;
    try {
      const body = (await res.json()) as {
        error?: { unavailable_reason?: string; recovery_url?: string };
        unavailable_reason?: string;
        recovery_url?: string;
      };
      reason = body.error?.unavailable_reason ?? body.unavailable_reason ?? null;
      recoveryUrl = body.error?.recovery_url ?? body.recovery_url ?? null;
    } catch {
      // Ignore non-JSON error body
    }
    return {
      ok: false,
      status: res.status,
      models: [],
      enabledModels: [],
      unavailableReason: reason,
      recoveryUrl,
    };
  }

  const payload = (await res.json()) as { data?: GatewayModel[] };
  const models = Array.isArray(payload.data) ? payload.data : [];
  const enabledModels = models.filter(
    (m) => m.enabled !== false && (m.expiration_date ?? null) === null,
  );

  const firstLocked = models.find((m) => m.enabled === false);

  return {
    ok: true,
    status: res.status,
    models,
    enabledModels,
    unavailableReason:
      enabledModels.length === 0
        ? (firstLocked?.unavailable_reason ?? "no_enabled_models")
        : null,
    recoveryUrl:
      enabledModels.length === 0 ? (firstLocked?.recovery_url ?? null) : null,
  };
}

/**
 * Generates short greeting card copy via `@neon/ai-sdk-provider`, which reads
 * `NEON_AI_GATEWAY_BASE_URL` and `NEON_AI_GATEWAY_TOKEN` automatically.
 */
export async function generateGreetingText(params: {
  occasion: string;
  tone: string;
  recipient?: string;
  modelId?: string;
}) {
  const catalog = await listGatewayModels();
  if (!catalog.ok || catalog.enabledModels.length === 0) {
    return {
      ok: false as const,
      status: 403,
      error:
        catalog.unavailableReason === "paid_plan_required"
          ? "Neon AI Gateway needs prepaid credits before models can be called."
          : "No enabled AI Gateway models are currently available on this account.",
      unavailableReason: catalog.unavailableReason,
      recoveryUrl: catalog.recoveryUrl,
    };
  }

  const candidates = catalog.enabledModels.filter(
    (m) => m.features?.chat || m.features?.responses,
  );
  const chosen = params.modelId
    ? catalog.enabledModels.find((m) => m.id === params.modelId)
    : (candidates[0] ?? catalog.enabledModels[0]);

  if (!chosen) {
    return {
      ok: false as const,
      status: 400,
      error: `Model "${params.modelId}" is not enabled on this branch.`,
      unavailableReason: null,
      recoveryUrl: null,
    };
  }

  const recipientLine = params.recipient
    ? ` for ${params.recipient}`
    : "";

  const { text } = await generateText({
    model: neon(chosen.id),
    prompt: `Write one concise, heartfelt greeting card message (2-3 sentences max) for ${params.occasion}${recipientLine} in a ${params.tone} tone. Return only the card message text.`,
  });

  return {
    ok: true as const,
    model: chosen.id,
    message: text.trim(),
  };
}
