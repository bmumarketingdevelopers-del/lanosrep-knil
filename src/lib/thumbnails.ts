import { join } from "node:path";

export const maxThumbnailUploadBytes = 5 * 1024 * 1024;

export const thumbnailUploadTypes = {
  "image/jpeg": { extension: "jpg", contentType: "image/jpeg" },
  "image/png": { extension: "png", contentType: "image/png" },
  "image/webp": { extension: "webp", contentType: "image/webp" },
} as const;

export function getUploadedThumbnailAsset(filename: string) {
  const match = filename.match(
    /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(jpg|png|webp)$/,
  );
  if (!match) return null;

  const extension = match[2];
  const contentType =
    extension === "jpg"
      ? "image/jpeg"
      : extension === "png"
        ? "image/png"
        : "image/webp";

  return {
    path: join(process.cwd(), "data", "uploads", `${match[1]}.${extension}`),
    contentType,
  };
}
