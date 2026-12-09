import { Camera, Link as LinkIcon } from "lucide-react";
import { getInstagramEmbedUrl } from "@/lib/instagram";

type Props = {
  url: string;
  thumbnailUrl: string | null | undefined;
  videoPreviewUrl: string | null | undefined;
  title: string;
  kind: "LINK" | "SOCIAL";
};

export default function LinkCardMedia({
  url,
  thumbnailUrl,
  videoPreviewUrl,
  title,
  kind,
}: Props) {
  if (videoPreviewUrl) {
    return (
      <video
        className="link-card-video"
        src={videoPreviewUrl}
        poster={thumbnailUrl || undefined}
        aria-label={`${title} video preview`}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
      />
    );
  }

  if (thumbnailUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="link-card-cover" src={thumbnailUrl} alt={`${title} preview`} loading="lazy" />
    );
  }

  const isInstagramReel = Boolean(getInstagramEmbedUrl(url));
  return (
    <div className={`link-card-fallback ${kind === "SOCIAL" ? "is-social" : ""}`}>
      <span className="link-card-fallback-icon">
        {isInstagramReel || kind === "SOCIAL" ? <Camera size={26} /> : <LinkIcon size={26} />}
      </span>
      <span className="link-card-fallback-title">
        {isInstagramReel ? "Video preview not added" : "Link preview"}
      </span>
    </div>
  );
}
