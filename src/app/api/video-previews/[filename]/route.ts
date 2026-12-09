import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { NextResponse } from "next/server";
import { getUploadedVideoPreviewAsset, maxVideoPreviewUploadBytes } from "@/lib/video-previews";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ filename: string }> };

function rangeNotSatisfiable(size: number) {
  return new Response(null, {
    status: 416,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Range": `bytes */${size}`,
    },
  });
}

function fileStream(path: string, start: number, end: number) {
  const source = createReadStream(path, { start, end });
  return new ReadableStream<Uint8Array>({
    start(controller) {
      source.on("data", (chunk: string | Buffer) => {
        const bytes = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
        controller.enqueue(new Uint8Array(bytes));
      });
      source.once("end", () => controller.close());
      source.once("error", (error) => controller.error(error));
    },
    cancel() {
      source.destroy();
    },
  });
}

async function serveVideo(request: Request, { params }: RouteContext, headOnly: boolean) {
  const { filename } = await params;
  const asset = getUploadedVideoPreviewAsset(filename);
  if (!asset) return new Response("Not found", { status: 404 });

  try {
    const fileStats = await stat(asset.path);
    const size = fileStats.size;
    if (size === 0 || size > maxVideoPreviewUploadBytes) {
      return new Response("Not found", { status: 404 });
    }

    const headers = new Headers({
      "Accept-Ranges": "bytes",
      "Content-Type": asset.contentType,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    });
    let start = 0;
    let end = size - 1;
    let status = 200;
    const range = request.headers.get("range");

    if (range) {
      const match = range.match(/^bytes=(\d*)-(\d*)$/);
      if (!match || (!match[1] && !match[2])) return rangeNotSatisfiable(size);

      const first = match[1] ? Number(match[1]) : null;
      const last = match[2] ? Number(match[2]) : null;
      if (
        (first !== null && !Number.isSafeInteger(first)) ||
        (last !== null && !Number.isSafeInteger(last)) ||
        (first !== null && last !== null && first > last)
      ) {
        return rangeNotSatisfiable(size);
      }

      if (first === null) {
        if (!last || last < 0) return rangeNotSatisfiable(size);
        start = Math.max(size - last, 0);
      } else {
        start = first;
        end = last === null ? size - 1 : Math.min(last, size - 1);
      }

      if (start >= size || start > end) return rangeNotSatisfiable(size);
      status = 206;
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    }

    headers.set("Content-Length", String(end - start + 1));
    return new Response(headOnly ? null : fileStream(asset.path, start, end), { status, headers });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return new Response("Not found", { status: 404 });
    }
    console.error("Video preview could not be served", error);
    return NextResponse.json({ error: "Could not load the video preview" }, { status: 500 });
  }
}

export async function GET(request: Request, context: RouteContext) {
  return serveVideo(request, context, false);
}

export async function HEAD(request: Request, context: RouteContext) {
  return serveVideo(request, context, true);
}
