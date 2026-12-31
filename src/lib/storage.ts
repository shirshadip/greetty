import "server-only";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { UPLOADS_BUCKET, getStorageEnv } from "@/lib/neon-env";

let cachedFiles: Files | null = null;

export function getUploadsStorage(): Files {
  if (cachedFiles) return cachedFiles;

  // Validates AWS_* branch credentials before constructing the S3-backed client.
  getStorageEnv();

  cachedFiles = new Files({
    adapter: neon({ bucket: UPLOADS_BUCKET }),
  });
  return cachedFiles;
}

export const ALLOWED_UPLOAD_MIME_TYPES = new Map<
  string,
  { ext: string; kind: "image" | "audio" }
>([
  ["image/png", { ext: "png", kind: "image" }],
  ["image/jpeg", { ext: "jpg", kind: "image" }],
  ["image/webp", { ext: "webp", kind: "image" }],
  ["image/gif", { ext: "gif", kind: "image" }],
  ["audio/mpeg", { ext: "mp3", kind: "audio" }],
  ["audio/wav", { ext: "wav", kind: "audio" }],
  ["audio/ogg", { ext: "ogg", kind: "audio" }],
]);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MiB

export function buildUserUploadKey(userId: string, ext: string): string {
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, "");
  return `uploads/${safeUser}/${crypto.randomUUID()}.${ext}`;
}
