import { readFile, stat } from "node:fs/promises";
import { NextResponse } from "next/server";
import { getUploadedThumbnailAsset, maxThumbnailUploadBytes } from "@/lib/thumbnails";

type RouteContext = { params: Promise<{ filename: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { filename } = await params;
  const asset = getUploadedThumbnailAsset(filename);
  if (!asset) return new Response("Not found", { status: 404 });

  try {
    const fileStats = await stat(asset.path);
    if (fileStats.size === 0 || fileStats.size > maxThumbnailUploadBytes) {
      return new Response("Not found", { status: 404 });
    }
    const image = await readFile(asset.path);
    return new Response(image, {
      headers: {
        "Content-Type": asset.contentType,
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return new Response("Not found", { status: 404 });
    }
    console.error("Thumbnail could not be served", error);
    return NextResponse.json({ error: "Could not load the thumbnail image" }, { status: 500 });
  }
}
