import { join } from "node:path";

export { maxVideoPreviewUploadBytes } from "./video-preview-constants";

export function getUploadedVideoPreviewAsset(filename: string) {
  const match = filename.match(
    /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.mp4$/,
  );
  if (!match) return null;

  return {
    path: join(process.cwd(), "data", "uploads", `${match[1]}.mp4`),
    contentType: "video/mp4",
  };
}
