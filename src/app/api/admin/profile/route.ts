import { NextResponse } from "next/server";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { profileSchema } from "@/lib/validation";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await prisma.profile.findUnique({
    where: { ownerId: session.adminId },
    include: { links: { orderBy: { createdAt: "desc" } } },
  });
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  return NextResponse.json(profile);
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin is not allowed" }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Profile details are invalid" }, { status: 400 });
  }

  const existing = await prisma.profile.findUnique({
    where: { ownerId: session.adminId },
  });
  if (!existing) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  const slugOwner = await prisma.profile.findUnique({
    where: { slug: parsed.data.slug },
    select: { ownerId: true },
  });
  if (slugOwner && slugOwner.ownerId !== session.adminId) {
    return NextResponse.json({ error: "That profile URL is already taken" }, { status: 409 });
  }

  const profile = await prisma.profile.update({
    where: { ownerId: session.adminId },
    data: {
      ...parsed.data,
      avatarUrl: parsed.data.avatarUrl || null,
    },
  });

  return NextResponse.json(profile);
}
