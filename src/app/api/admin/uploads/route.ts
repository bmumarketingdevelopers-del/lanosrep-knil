import { randomUUID } from "node:crypto";
import { mkdir, open, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { maxThumbnailUploadBytes, thumbnailUploadTypes } from "@/lib/thumbnails";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin is not allowed" }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const contentType = request.headers.get("content-type")?.split(";")[0].trim();
  const uploadType = Object.entries(thumbnailUploadTypes).find(([type]) => type === contentType)?.[1];
  if (!uploadType) {
    return NextResponse.json({ error: "Choose a JPEG, PNG, or WebP image" }, { status: 415 });
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const declaredLength = Number(contentLength);
    if (!Number.isSafeInteger(declaredLength) || declaredLength < 0) {
      return NextResponse.json({ error: "Image size is invalid" }, { status: 400 });
    }
    if (declaredLength > maxThumbnailUploadBytes) {
      return NextResponse.json({ error: "Image must be 5 MB or smaller" }, { status: 413 });
    }
  }
  if (!request.body) {
    return NextResponse.json({ error: "Image file is empty" }, { status: 400 });
  }

  const { extension } = uploadType;
  const id = randomUUID();
  const uploadDirectory = join(process.cwd(), "data", "uploads");
  const temporaryPath = join(uploadDirectory, `${id}.tmp`);
  const imagePath = join(uploadDirectory, `${id}.${extension}`);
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
        if (totalBytes > maxThumbnailUploadBytes) {
          exceededLimit = true;
          await reader.cancel();
          throw new Error("Image exceeds upload size limit");
        }
        for (let offset = 0; offset < value.byteLength;) {
          const { bytesWritten } = await uploadFile.write(value, offset, value.byteLength - offset);
          if (bytesWritten === 0) throw new Error("Could not write the uploaded image");
          offset += bytesWritten;
        }
      }
    } finally {
      reader.releaseLock();
      await uploadFile.close();
    }

    if (totalBytes === 0) {
      return NextResponse.json({ error: "Image file is empty" }, { status: 400 });
    }

    const signatureFile = await open(temporaryPath, "r");
    const signature = Buffer.alloc(12);
    let bytesRead = 0;
    try {
      ({ bytesRead } = await signatureFile.read(signature, 0, signature.length, 0));
    } finally {
      await signatureFile.close();
    }

    const isJpeg = contentType === "image/jpeg" && signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff;
    const isPng =
      contentType === "image/png" &&
      signature.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isWebp =
      contentType === "image/webp" &&
      bytesRead >= 12 &&
      signature.toString("ascii", 0, 4) === "RIFF" &&
      signature.toString("ascii", 8, 12) === "WEBP";

    if (!isJpeg && !isPng && !isWebp) {
      return NextResponse.json({ error: "The selected file is not a supported image" }, { status: 415 });
    }

    await rename(temporaryPath, imagePath);
    stored = true;
    return NextResponse.json({ thumbnailUrl: `/api/uploads/${id}.${extension}` });
  } catch (error) {
    if (exceededLimit) {
      return NextResponse.json({ error: "Image must be 5 MB or smaller" }, { status: 413 });
    }
    console.error("Thumbnail upload failed", error);
    return NextResponse.json({ error: "Could not save the thumbnail image" }, { status: 500 });
  } finally {
    if (!stored) await rm(temporaryPath, { force: true });
  }
}
