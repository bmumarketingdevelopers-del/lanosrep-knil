import { NextResponse } from "next/server";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createLinkSchema } from "@/lib/validation";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin is not allowed" }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createLinkSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Link details are invalid" }, { status: 400 });
  }

  const profile = await prisma.profile.findUnique({
    where: { ownerId: session.adminId },
    select: { id: true },
  });
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  const { description, thumbnailUrl, videoPreviewUrl, accessLabel, ...linkData } = parsed.data;
  const link = await prisma.link.create({
    data: {
      ...linkData,
      description: description || null,
      thumbnailUrl: thumbnailUrl || null,
      videoPreviewUrl: videoPreviewUrl || null,
      accessLabel: accessLabel || null,
      profileId: profile.id,
      createdAt: new Date(),
    },
  });

  return NextResponse.json(link, { status: 201 });
}
