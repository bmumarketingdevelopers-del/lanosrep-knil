import { randomUUID } from "node:crypto";
import { mkdir, open, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { maxVideoPreviewUploadBytes } from "@/lib/video-preview-constants";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin is not allowed" }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (request.headers.get("content-type")?.split(";")[0].trim() !== "video/mp4") {
    return NextResponse.json({ error: "Choose an MP4 video" }, { status: 415 });
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const declaredLength = Number(contentLength);
    if (!Number.isSafeInteger(declaredLength) || declaredLength < 0) {
      return NextResponse.json({ error: "Video size is invalid" }, { status: 400 });
    }
    if (declaredLength > maxVideoPreviewUploadBytes) {
      return NextResponse.json({ error: "Video must be 30 MB or smaller" }, { status: 413 });
    }
  }
  if (!request.body) {
    return NextResponse.json({ error: "Video file is empty" }, { status: 400 });
  }

  const id = randomUUID();
  const uploadDirectory = join(process.cwd(), "data", "uploads");
  const temporaryPath = join(uploadDirectory, `${id}.tmp`);
  const videoPath = join(uploadDirectory, `${id}.mp4`);
  let totalBytes = 0;
  let exceededLimit = false;
  let stored = false;

  try {
    await mkdir(uploadDirectory, { recursive: true });

    const uploadFile = await open(temporaryPath, "wx", 0o600);
    const reader = request.body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > maxVideoPreviewUploadBytes) {
          exceededLimit = true;
          await reader.cancel();
          throw new Error("Video exceeds upload size limit");
        }
        for (let offset = 0; offset < value.byteLength;) {
          const { bytesWritten } = await uploadFile.write(value, offset, value.byteLength - offset);
          if (bytesWritten === 0) throw new Error("Could not write the uploaded video");
          offset += bytesWritten;
        }
      }
    } finally {
      reader.releaseLock();
      await uploadFile.close();
    }

    if (totalBytes === 0) {
      return NextResponse.json({ error: "Video file is empty" }, { status: 400 });
    }

    const signatureFile = await open(temporaryPath, "r");
    const signature = Buffer.alloc(8);
    let bytesRead = 0;
    try {
      ({ bytesRead } = await signatureFile.read(signature, 0, signature.length, 0));
    } finally {
      await signatureFile.close();
    }

    if (bytesRead < 8 || signature.toString("ascii", 4, 8) !== "ftyp") {
      return NextResponse.json({ error: "The selected file is not a supported MP4 video" }, { status: 415 });
    }

    await rename(temporaryPath, videoPath);
    stored = true;
    return NextResponse.json({ videoPreviewUrl: `/api/video-previews/${id}.mp4` });
  } catch (error) {
    if (exceededLimit) {
      return NextResponse.json({ error: "Video must be 30 MB or smaller" }, { status: 413 });
    }
    console.error("Video preview upload failed", error);
    return NextResponse.json({ error: "Could not save the video preview" }, { status: 500 });
  } finally {
    if (!stored) await rm(temporaryPath, { force: true });
  }
}
