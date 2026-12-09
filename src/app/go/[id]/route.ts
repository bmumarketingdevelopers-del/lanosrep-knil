import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  const link = await prisma.link.findUnique({
    where: { id },
    select: { id: true, url: true, profileId: true, isEnabled: true },
  });

  if (!link || !link.isEnabled) {
    return new NextResponse("This link is no longer available.", { status: 404 });
  }

  await prisma.analyticsEvent.create({
    data: { profileId: link.profileId, linkId: link.id, type: "LINK_CLICK" },
  });

  return NextResponse.redirect(link.url, 302);
}
