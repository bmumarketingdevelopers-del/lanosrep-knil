import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Dashboard from "./dashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const profile = await prisma.profile.findUnique({
    where: { ownerId: session.adminId },
    include: { links: { orderBy: { createdAt: "desc" } } },
  });
  if (!profile) {
    return (
      <main className="setup-error">
        <h1>Your profile hasn&apos;t been initialized yet.</h1>
        <p>Run the database seed command described in the project README, then sign in again.</p>
      </main>
    );
  }

  const [views, clicks] = await Promise.all([
    prisma.analyticsEvent.count({
      where: { profileId: profile.id, type: "PROFILE_VIEW" },
    }),
    prisma.analyticsEvent.count({
      where: { profileId: profile.id, type: "LINK_CLICK" },
    }),
  ]);

  return (
    <Dashboard
      initialProfile={{
        id: profile.id,
        slug: profile.slug,
        name: profile.name,
        bio: profile.bio,
        avatarUrl: profile.avatarUrl ?? "",
        theme: profile.theme,
        backgroundColor: profile.backgroundColor,
        buttonStyle: profile.buttonStyle,
        fontFamily: profile.fontFamily,
        links: profile.links.map((link) => ({
          id: link.id,
          title: link.title,
          url: link.url,
          description: link.description,
          thumbnailUrl: link.thumbnailUrl,
          videoPreviewUrl: link.videoPreviewUrl,
          accessLabel: link.accessLabel,
          kind: link.kind === "SOCIAL" ? "SOCIAL" : "LINK",
          icon: link.icon,
          isEnabled: link.isEnabled,
          newTab: link.newTab,
          createdAt: link.createdAt.toISOString(),
        })),
      }}
      initialAnalytics={{ views, clicks }}
      email={session.admin.email}
    />
  );
}
