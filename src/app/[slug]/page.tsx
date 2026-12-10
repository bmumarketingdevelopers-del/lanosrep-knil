import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import LinkCardMedia from "@/components/link-card-media";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export default async function PublicProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const profile = await prisma.profile.findUnique({
    where: { slug: slug.toLowerCase() },
    include: { links: { where: { isEnabled: true }, orderBy: { createdAt: "desc" } } },
  });

  if (!profile) notFound();

  await prisma.analyticsEvent.create({
    data: { profileId: profile.id, type: "PROFILE_VIEW" },
  });

  return (
    <main
      className={`public-shell theme-${profile.theme} font-${profile.fontFamily}`}
      style={{ backgroundColor: profile.backgroundColor }}
    >
      <div className="public-glow public-glow-one" />
      <div className="public-glow public-glow-two" />
      <section className="public-card">
        <div className="public-avatar-wrap">
          {profile.avatarUrl ? (
            // External profile images are user-provided; a plain img avoids requiring arbitrary remote hosts in Next config.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="public-avatar" src={profile.avatarUrl} alt={`${profile.name} profile`} />
          ) : (
            <div className="public-avatar public-avatar-placeholder">
              {profile.name.trim().charAt(0).toUpperCase()}
            </div>
          )}
          <span className="avatar-presence" aria-label="Profile active" />
        </div>

        <p className="public-handle">@{profile.slug}</p>
        <h1>{profile.name}</h1>
        {profile.bio && <p className="public-bio">{profile.bio}</p>}

        {profile.links.length > 0 ? (
          <div className="public-links">
            {profile.links.map((link) => (
              <article
                key={link.id}
                className={`public-link-card ${profile.buttonStyle === "outline" ? "is-outline" : ""}`}
              >
                <div className="public-link-media">
                  <LinkCardMedia
                    url={link.url}
                    thumbnailUrl={link.thumbnailUrl}
                    videoPreviewUrl={link.videoPreviewUrl}
                    title={link.title}
                    kind={link.kind === "SOCIAL" ? "SOCIAL" : "LINK"}
                  />
                  <a
                    className="public-link-media-hitarea"
                    href={`/go/${link.id}`}
                    target={link.newTab ? "_blank" : undefined}
                    rel={link.newTab ? "noopener noreferrer" : undefined}
                    aria-label={`Open ${link.title}`}
                  />
                </div>
                <div className="public-link-copy">
                  <h2>{link.title}</h2>
                  {link.description && <p>{link.description}</p>}
                  <a
                    className="public-link-access"
                    href={`/go/${link.id}`}
                    target={link.newTab ? "_blank" : undefined}
                    rel={link.newTab ? "noopener noreferrer" : undefined}
                  >
                    {link.accessLabel || "Access the link"} <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="empty-public-links">Links are on their way.</p>
        )}

        <footer className="public-footer">
          <span>made with</span>
          <span className="footer-mark">the promise-links</span>
          <span className="footer-spark">✳</span>
        </footer>
      </section>
    </main>
  );
}
