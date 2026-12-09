import { NextResponse } from "next/server";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateLinkSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin is not allowed" }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = updateLinkSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) {
    return NextResponse.json({ error: "Link details are invalid" }, { status: 400 });
  }

  const { id } = await params;
  const link = await prisma.link.findFirst({
    where: { id, profile: { ownerId: session.adminId } },
    select: { id: true },
  });
  if (!link) return NextResponse.json({ error: "Link not found" }, { status: 404 });

  const { description, thumbnailUrl, videoPreviewUrl, accessLabel, ...linkData } = parsed.data;
  const updated = await prisma.link.update({
    where: { id },
    data: {
      ...linkData,
      ...(description !== undefined ? { description: description || null } : {}),
      ...(thumbnailUrl !== undefined ? { thumbnailUrl: thumbnailUrl || null } : {}),
      ...(videoPreviewUrl !== undefined ? { videoPreviewUrl: videoPreviewUrl || null } : {}),
      ...(accessLabel !== undefined ? { accessLabel: accessLabel || null } : {}),
    },
  });
  return NextResponse.json(updated);
}

export async function DELETE(request: Request, { params }: RouteContext) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin is not allowed" }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const result = await prisma.link.deleteMany({
    where: { id, profile: { ownerId: session.adminId } },
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "Link not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
