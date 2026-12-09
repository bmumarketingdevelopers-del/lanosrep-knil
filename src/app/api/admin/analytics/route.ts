import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await prisma.profile.findUnique({
    where: { ownerId: session.adminId },
    select: { id: true },
  });
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  const [views, clicks, linkClicks] = await Promise.all([
    prisma.analyticsEvent.count({
      where: { profileId: profile.id, type: "PROFILE_VIEW" },
    }),
    prisma.analyticsEvent.count({
      where: { profileId: profile.id, type: "LINK_CLICK" },
    }),
    prisma.analyticsEvent.groupBy({
      by: ["linkId"],
      where: { profileId: profile.id, type: "LINK_CLICK", linkId: { not: null } },
      _count: { _all: true },
    }),
  ]);

  return NextResponse.json({
    views,
    clicks,
    linkClicks: Object.fromEntries(
      linkClicks
        .filter((item): item is typeof item & { linkId: string } => item.linkId !== null)
        .map((item) => [item.linkId, item._count._all]),
    ),
  });
}
