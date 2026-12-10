"use client";

import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  ExternalLink,
  Eye,
  Globe2,
  Link as LinkIcon,
  LogOut,
  MoreHorizontal,
  Plus,
  Save,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import LinkCardMedia from "@/components/link-card-media";
import { maxVideoPreviewUploadBytes } from "@/lib/video-preview-constants";

type LinkItem = {
  id: string;
  title: string;
  url: string;
  description: string | null;
  thumbnailUrl: string | null;
  videoPreviewUrl: string | null;
  accessLabel: string | null;
  kind: "LINK" | "SOCIAL";
  icon: string;
  isEnabled: boolean;
  newTab: boolean;
  createdAt: string;
};

type LinkPayload = Pick<
  LinkItem,
  "title" | "url" | "description" | "thumbnailUrl" | "videoPreviewUrl" | "accessLabel" | "kind" | "icon" | "newTab"
> &
  Partial<Pick<LinkItem, "id" | "isEnabled">>;

type ProfileData = {
  id: string;
  slug: string;
  name: string;
  bio: string;
  avatarUrl: string;
  theme: string;
  backgroundColor: string;
  buttonStyle: string;
  fontFamily: string;
  links: LinkItem[];
};

type Tab = "links" | "profile" | "appearance" | "analytics";
type Props = {
  initialProfile: ProfileData;
  initialAnalytics: { views: number; clicks: number };
  email: string;
};

const tabs: { id: Tab; label: string; icon: typeof LinkIcon }[] = [
  { id: "links", label: "My links", icon: LinkIcon },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "appearance", label: "Appearance", icon: Sparkles },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
];

export default function Dashboard({ initialProfile, initialAnalytics, email }: Props) {
  const router = useRouter();
  const [profile, setProfile] = useState(initialProfile);
  const [analytics, setAnalytics] = useState(initialAnalytics);
  const [tab, setTab] = useState<Tab>("links");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
  const [showNewLink, setShowNewLink] = useState(false);
  const [linkClicks, setLinkClicks] = useState<Record<string, number>>({});

  const activeLinks = useMemo(
    () => profile.links.filter((link) => link.isEnabled).length,
    [profile.links],
  );

  async function saveProfile(patch: Partial<ProfileData>) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...profile, ...patch }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save your profile.");
      setProfile((current) => ({ ...current, ...result }));
      setNotice("Changes saved");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  }

  async function saveLink(link: LinkPayload) {
    setBusy(true);
    setNotice("");
    try {
      const isExisting = Boolean(link.id);
      const response = await fetch(
        isExisting ? `/api/admin/links/${link.id}` : "/api/admin/links",
        {
          method: isExisting ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(link),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save the link.");
      setProfile((current) => ({
        ...current,
        links: isExisting
          ? current.links.map((item) => item.id === result.id ? result : item)
          : [result, ...current.links].sort(
              (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
            ),
      }));
      setEditingLink(null);
      setShowNewLink(false);
      setNotice("Link saved");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save the link.");
    } finally {
      setBusy(false);
    }
  }

  async function updateLink(id: string, patch: Partial<LinkItem>) {
    const previous = profile.links;
    setProfile((current) => ({
      ...current,
      links: current.links.map((link) => link.id === id ? { ...link, ...patch } : link),
    }));
    try {
      const response = await fetch(`/api/admin/links/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Could not update the link.");
      }
    } catch (error) {
      setProfile((current) => ({ ...current, links: previous }));
      setNotice(error instanceof Error ? error.message : "Could not update the link.");
    }
  }

  async function deleteLink(id: string) {
    try {
      const response = await fetch(`/api/admin/links/${id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete the link.");
      setProfile((current) => ({
        ...current,
        links: current.links.filter((link) => link.id !== id),
      }));
      setEditingLink(null);
      setNotice("Link removed");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete the link.");
    }
  }

  async function loadAnalytics() {
    try {
      const response = await fetch("/api/admin/analytics");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load analytics.");
      setAnalytics({ views: result.views, clicks: result.clicks });
      setLinkClicks(result.linkClicks);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not load analytics.");
    }
  }

  async function handleLogout() {
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not sign out. Please try again.");
      router.replace("/admin/login");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not sign out.");
    }
  }

  const publicHref = `/${profile.slug}`;

  return (
    <main className="studio-shell">
      <aside className="studio-sidebar">
        <Link className="brand-lockup studio-brand" href="/">
          <span className="brand-glyph">p.</span><span>the promise-links</span>
        </Link>
        <div className="sidebar-profile">
          <div className="sidebar-avatar">{profile.name.charAt(0).toUpperCase()}</div>
          <div className="sidebar-profile-text"><strong>{profile.name}</strong><span>Personal page</span></div>
          <MoreHorizontal size={19} />
        </div>
        <p className="sidebar-label">WORKSPACE</p>
        <nav className="studio-nav" aria-label="Dashboard sections">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} className={tab === id ? "active" : ""} onClick={() => { setTab(id); if (id === "analytics") void loadAnalytics(); }}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
              {id === "links" && <span className="nav-count">{profile.links.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a className="sidebar-public-link" href={publicHref} target="_blank" rel="noreferrer">
            <span className="sidebar-public-icon"><Globe2 size={16} /></span>
            <span><strong>My public page</strong><small>promise-links.vercel.app/{profile.slug}</small></span>
            <ExternalLink size={14} />
          </a>
          <div className="sidebar-account">
            <span className="account-avatar">{email.charAt(0).toUpperCase()}</span>
            <span className="account-email">{email}</span>
            <button className="icon-button" aria-label="Sign out" onClick={handleLogout}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      <section className="studio-content">
        <header className="studio-header">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-divider">/</span><strong>{tabs.find((item) => item.id === tab)?.label}</strong></div>
          <div className="header-actions">
            {notice && <span className={notice.includes("Could not") || notice.includes("invalid") ? "save-error" : "save-success"}><Check size={14} />{notice}</span>}
            <a className="view-page-button" href={publicHref} target="_blank" rel="noreferrer"><Eye size={16} /> View page <ArrowUpRightIcon /></a>
            {tab === "links" && <button className="primary-button header-add-button" onClick={() => setShowNewLink(true)}><Plus size={16} /> Add link</button>}
          </div>
        </header>

        <div className="studio-scroll">
          <div className="workspace-heading">
            <div>
              <p className="eyebrow">YOUR PERSONAL SPACE</p>
              <h1>{tab === "links" ? "Make it yours." : tabs.find((item) => item.id === tab)?.label}</h1>
              <p className="workspace-subtitle">{tab === "links" ? "A home for all the things you want to share." : "A few thoughtful details make your page feel like you."}</p>
            </div>
            {tab === "links" && <div className="page-status"><span className="status-dot" /> Page is live <ChevronDown size={14} /></div>}
          </div>

          <div className="studio-grid">
            <div className="editor-column">
              {tab === "links" && (
                <section className="editor-card links-card">
                  <div className="section-heading">
                    <div><h2>Your links</h2><p>{activeLinks} visible · {profile.links.length} total · newest first</p></div>
                    <button className="add-link-button" onClick={() => setShowNewLink(true)}><Plus size={15} /> Add a link</button>
                  </div>
                  {profile.links.length === 0 ? (
                    <div className="empty-links"><div className="empty-link-icon"><LinkIcon size={20} /></div><strong>Your page is waiting for its first link.</strong><p>Add your portfolio, socials, or anything you want to share.</p><button className="primary-button" onClick={() => setShowNewLink(true)}><Plus size={16} /> Add your first link</button></div>
                  ) : (
                    <div className="link-list">
                      {profile.links.map((link) => (
                        <article key={link.id} className={`link-row ${!link.isEnabled ? "is-disabled" : ""}`}>
                          <div className="admin-link-media">
                            <LinkCardMedia url={link.url} thumbnailUrl={link.thumbnailUrl} videoPreviewUrl={link.videoPreviewUrl} title={link.title} kind={link.kind} />
                          </div>
                          <button className="link-row-content" onClick={() => setEditingLink(link)}>
                            <strong>{link.title}</strong>
                            {link.description && <span>{link.description}</span>}
                            <span>{link.url}</span>
                          </button>
                          <div className="link-row-actions">
                            <button className={`toggle-switch ${link.isEnabled ? "on" : ""}`} aria-label={link.isEnabled ? "Disable link" : "Enable link"} aria-pressed={link.isEnabled} onClick={() => void updateLink(link.id, { isEnabled: !link.isEnabled })}><span /></button>
                            <button className="edit-link-button" aria-label={`Edit ${link.title}`} onClick={() => setEditingLink(link)}><MoreHorizontal size={19} /></button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                  {profile.links.length > 0 && <button className="add-link-row" onClick={() => setShowNewLink(true)}><Plus size={17} /> Add another link</button>}
                </section>
              )}

              {tab === "profile" && (
                <section className="editor-card">
                  <div className="section-heading"><div><h2>Your profile</h2><p>Introduce yourself in a few words.</p></div><UserRound size={19} /></div>
                  <div className="profile-form">
                    <label className="field-label">Display name<input value={profile.name} maxLength={80} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label>
                    <label className="field-label">Short bio<textarea value={profile.bio} maxLength={240} rows={4} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} /><span className="field-hint">{profile.bio.length}/240 characters</span></label>
                    <label className="field-label">Profile image URL<input value={profile.avatarUrl} placeholder="https://..." onChange={(event) => setProfile({ ...profile, avatarUrl: event.target.value })} /><span className="field-hint">Use a public HTTPS image URL.</span></label>
                    <label className="field-label">Your page URL<div className="slug-field"><span>promise-links.vercel.app/</span><input value={profile.slug} maxLength={30} onChange={(event) => setProfile({ ...profile, slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} /></div></label>
                    <button className="primary-button save-button" disabled={busy} onClick={() => void saveProfile({})}><Save size={16} /> Save profile</button>
                  </div>
                </section>
              )}

              {tab === "appearance" && (
                <section className="editor-card">
                  <div className="section-heading"><div><h2>Make it feel like you</h2><p>Choose a look for your public page.</p></div><Settings2 size={19} /></div>
                  <div className="appearance-form">
                    <p className="field-label">Choose a mood</p>
                    <div className="theme-options">
                      {[["paper", "Soft paper", "#f5f2eb"], ["midnight", "After hours", "#1a1b24"], ["sage", "Garden", "#e7eee6"]].map(([value, name, color]) => (
                        <button key={value} className={`theme-option theme-${value} ${profile.theme === value ? "selected" : ""}`} onClick={() => setProfile({ ...profile, theme: value, backgroundColor: color })}>
                          <span className="theme-swatch" style={{ backgroundColor: color }}><span /></span><strong>{name}</strong>{profile.theme === value && <Check size={15} />}
                        </button>
                      ))}
                    </div>
                    <label className="field-label">Background color<div className="color-control"><input type="color" value={profile.backgroundColor} onChange={(event) => setProfile({ ...profile, backgroundColor: event.target.value })} /><span>{profile.backgroundColor}</span></div></label>
                    <p className="field-label">Link button style</p>
                    <div className="button-style-options">
                      <button className={profile.buttonStyle === "solid" ? "selected" : ""} onClick={() => setProfile({ ...profile, buttonStyle: "solid" })}><span className="style-solid" /> Solid</button>
                      <button className={profile.buttonStyle === "outline" ? "selected" : ""} onClick={() => setProfile({ ...profile, buttonStyle: "outline" })}><span className="style-outline" /> Outline</button>
                    </div>
                    <label className="field-label">Typography<select value={profile.fontFamily} onChange={(event) => setProfile({ ...profile, fontFamily: event.target.value })}><option value="sans">Modern sans</option><option value="serif">Editorial serif</option></select></label>
                    <button className="primary-button save-button" disabled={busy} onClick={() => void saveProfile({})}><Save size={16} /> Save appearance</button>
                  </div>
                </section>
              )}

              {tab === "analytics" && (
                <section className="editor-card analytics-card">
                  <div className="section-heading"><div><h2>A little insight</h2><p>How people are finding their way around.</p></div><BarChart3 size={19} /></div>
                  <div className="analytics-stats"><div><span className="stat-label">PAGE VIEWS</span><strong>{analytics.views.toLocaleString()}</strong><small>All-time profile visits</small></div><div><span className="stat-label">LINK CLICKS</span><strong>{analytics.clicks.toLocaleString()}</strong><small>All-time link visits</small></div></div>
                  <h3 className="analytics-list-heading">Your most loved links</h3>
                  <div className="analytics-link-list">{profile.links.map((link) => <div key={link.id}><span>{link.title}</span><strong>{(linkClicks[link.id] || 0).toLocaleString()} <small>clicks</small></strong></div>)}</div>
                  <p className="privacy-note">Just the basics. No personal visitor data is stored.</p>
                </section>
              )}

              <div className="help-note"><Sparkles size={15} /><span>Little changes make a big difference. Your page updates as soon as you save.</span></div>
            </div>

            <aside className="preview-column">
              <div className="preview-heading"><span><Eye size={15} /> LIVE PREVIEW</span><span className="preview-device">PHONE</span></div>
              <div className={`phone-frame theme-${profile.theme} font-${profile.fontFamily}`} style={{ backgroundColor: profile.backgroundColor }}>
                <div className="phone-status"><span>9:41</span><span>●●● ▰</span></div>
                <div className="phone-content">
                  <div className="preview-avatar">
                    {profile.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={profile.avatarUrl} alt="" />
                    ) : profile.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="preview-handle">@{profile.slug}</span>
                  <h3>{profile.name || "Your name"}</h3>
                  {profile.bio && <p>{profile.bio}</p>}
                  <div className="preview-links">
                    {profile.links.filter((link) => link.isEnabled).map((link) => (
                      <article key={link.id} className="preview-link-card">
                        <div className="preview-link-media">
                          <LinkCardMedia url={link.url} thumbnailUrl={link.thumbnailUrl} videoPreviewUrl={link.videoPreviewUrl} title={link.title} kind={link.kind} />
                        </div>
                        <div className="preview-link-copy">
                          <strong>{link.title}</strong>
                          {link.description && <span>{link.description}</span>}
                          <span className="preview-access-label">{link.accessLabel || "Access the link"} <ArrowUpRightIcon /></span>
                        </div>
                      </article>
                    ))}
                    {activeLinks === 0 && <div className="preview-link preview-link-placeholder">Your links will appear here</div>}
                  </div>
                  <div className="preview-footer">made with <strong>the promise-links</strong> <span>✳</span></div>
                </div>
                <div className="phone-home-indicator" />
              </div>
              <p className="preview-caption">A little home for everything you do.</p>
              <a className="preview-open-link" href={publicHref} target="_blank" rel="noreferrer">Open your live page <ArrowRight size={14} /></a>
            </aside>
          </div>
        </div>
      </section>

      {(showNewLink || editingLink) && (
        <LinkEditor
          link={editingLink}
          busy={busy}
          onClose={() => { setShowNewLink(false); setEditingLink(null); }}
          onSave={saveLink}
          onDelete={editingLink ? () => void deleteLink(editingLink.id) : undefined}
        />
      )}
    </main>
  );
}

function ArrowUpRightIcon() {
  return <ArrowRight className="arrow-diagonal" size={15} />;
}

function LinkEditor({
  link,
  busy,
  onClose,
  onSave,
  onDelete,
}: {
  link: LinkItem | null;
  busy: boolean;
  onClose: () => void;
  onSave: (link: LinkPayload) => Promise<void>;
  onDelete?: () => void;
}) {
  const [title, setTitle] = useState(link?.title ?? "");
  const [url, setUrl] = useState(link?.url ?? "");
  const [description, setDescription] = useState(link?.description ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(link?.thumbnailUrl ?? "");
  const [videoPreviewUrl, setVideoPreviewUrl] = useState(link?.videoPreviewUrl ?? "");
  const [accessLabel, setAccessLabel] = useState(link?.accessLabel ?? "");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [videoUploadError, setVideoUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [kind, setKind] = useState<"LINK" | "SOCIAL">(link?.kind ?? "LINK");
  const [icon, setIcon] = useState(link?.icon ?? "website");
  const [newTab, setNewTab] = useState(link?.newTab ?? true);
  const [error, setError] = useState("");
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const hasUploadedThumbnail = thumbnailUrl.startsWith("/api/uploads/");
  const hasUploadedVideo = videoPreviewUrl.startsWith("/api/video-previews/");

  function chooseThumbnail(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setUploadError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image must be 5 MB or smaller.");
      return;
    }
    setThumbnailFile(file);
    setThumbnailUrl("");
    setUploadError("");
  }

  function chooseVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type !== "video/mp4") {
      setVideoUploadError("Choose an MP4 video.");
      return;
    }
    if (file.size > maxVideoPreviewUploadBytes) {
      setVideoUploadError("Video must be 30 MB or smaller.");
      return;
    }
    setVideoFile(file);
    setVideoPreviewUrl("");
    setVideoUploadError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
    } catch {
      setError("Enter a complete link beginning with https://");
      return;
    }
    if (!title.trim()) {
      setError("Add a short title for this link.");
      return;
    }

    let savedThumbnailUrl = thumbnailUrl.trim();
    let savedVideoPreviewUrl = videoPreviewUrl.trim();
    let failedUpload: "thumbnail" | "video" = thumbnailFile ? "thumbnail" : "video";
    if (thumbnailFile || videoFile) {
      setUploading(true);
      try {
        if (thumbnailFile) {
          failedUpload = "thumbnail";
          setUploadError("");
          const response = await fetch("/api/admin/uploads", {
            method: "POST",
            headers: { "Content-Type": thumbnailFile.type },
            body: thumbnailFile,
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Could not upload the thumbnail.");
          savedThumbnailUrl = result.thumbnailUrl;
          setThumbnailUrl(savedThumbnailUrl);
          setThumbnailFile(null);
        }
        if (videoFile) {
          failedUpload = "video";
          setVideoUploadError("");
          const response = await fetch("/api/admin/video-uploads", {
            method: "POST",
            headers: { "Content-Type": videoFile.type },
            body: videoFile,
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Could not upload the video preview.");
          savedVideoPreviewUrl = result.videoPreviewUrl;
          setVideoPreviewUrl(savedVideoPreviewUrl);
          setVideoFile(null);
        }
      } catch (uploadFailure) {
        const message = uploadFailure instanceof Error ? uploadFailure.message : "Could not upload media.";
        if (failedUpload === "video") setVideoUploadError(message);
        else setUploadError(message);
        return;
      } finally {
        setUploading(false);
      }
    }

    await onSave({
      ...(link ? { id: link.id } : {}),
      title: title.trim(),
      url,
      description: description.trim(),
      thumbnailUrl: savedThumbnailUrl,
      videoPreviewUrl: savedVideoPreviewUrl,
      accessLabel: accessLabel.trim(),
      kind,
      icon: kind === "SOCIAL" ? icon : "link",
      newTab,
      ...(link ? { isEnabled: link.isEnabled } : {}),
    });
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (!busy && !uploading && event.target === event.currentTarget) onClose(); }}>
      <section className="link-editor-modal" role="dialog" aria-modal="true" aria-labelledby="link-editor-title">
        <div className="modal-heading"><div><p className="eyebrow">{link ? "LINK DETAILS" : "ADD SOMETHING GOOD"}</p><h2 id="link-editor-title">{link ? "Edit your link" : "Add a new link"}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close" disabled={busy || uploading}><X size={19} /></button></div>
        <form className="link-editor-form" onSubmit={submit}>
          <label className="field-label">What should it say?<input autoFocus required value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} placeholder="My portfolio" /></label>
          <label className="field-label">Where should it go?<input required value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://yourwebsite.com" type="url" /></label>
          <label className="field-label">Short description <span className="field-optional">(optional)</span><textarea value={description} maxLength={280} rows={3} onChange={(event) => setDescription(event.target.value)} placeholder="A little context about what people will find." /><span className="field-hint">{description.length}/280 characters</span></label>
          <label className="field-label">Button text <span className="field-optional">(optional)</span><input value={accessLabel} maxLength={40} onChange={(event) => setAccessLabel(event.target.value)} placeholder="Access the link" /><span className="field-hint">Leave blank to use “Access the link”.</span></label>
          <label className="field-label">Video preview URL <span className="field-optional">(optional)</span><input value={hasUploadedVideo ? "" : videoPreviewUrl} onChange={(event) => { setVideoPreviewUrl(event.target.value); setVideoFile(null); setVideoUploadError(""); }} placeholder="https://.../preview.mp4" type="url" /><span className="field-hint">Use a direct HTTPS video URL, or upload an MP4 below. Instagram links themselves don&apos;t provide a video-only autoplay preview.</span></label>
          <div className="thumbnail-upload">
            <input ref={videoInputRef} hidden type="file" accept="video/mp4" onChange={chooseVideo} />
            <div className="thumbnail-upload-actions">
              <button type="button" className="secondary-button" onClick={() => videoInputRef.current?.click()} disabled={busy || uploading}><Upload size={14} /> Choose video</button>
              {(videoFile || videoPreviewUrl) && <button type="button" className="thumbnail-remove-button" onClick={() => { setVideoFile(null); setVideoPreviewUrl(""); setVideoUploadError(""); }} disabled={busy || uploading}>Remove video</button>}
            </div>
            <span className="field-hint">{videoFile ? `${videoFile.name} selected · uploads when saved` : hasUploadedVideo ? "Uploaded video selected" : "MP4 · 30 MB maximum · plays muted and loops"}</span>
            {videoUploadError && <p className="form-error" role="alert">{videoUploadError}</p>}
          </div>
          <label className="field-label">Thumbnail image URL <span className="field-optional">(optional)</span><input value={hasUploadedThumbnail ? "" : thumbnailUrl} onChange={(event) => { setThumbnailUrl(event.target.value); setThumbnailFile(null); setUploadError(""); }} placeholder="https://.../thumbnail.jpg" type="url" /><span className="field-hint">Used as the video poster, or shown when no video preview is set.</span></label>
          <div className="thumbnail-upload">
            <input ref={thumbnailInputRef} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseThumbnail} />
            <div className="thumbnail-upload-actions">
              <button type="button" className="secondary-button" onClick={() => thumbnailInputRef.current?.click()} disabled={busy || uploading}><Upload size={14} /> Choose image</button>
              {(thumbnailFile || thumbnailUrl) && <button type="button" className="thumbnail-remove-button" onClick={() => { setThumbnailFile(null); setThumbnailUrl(""); setUploadError(""); }} disabled={busy || uploading}>Remove image</button>}
            </div>
            <span className="field-hint">{thumbnailFile ? `${thumbnailFile.name} selected · uploads when saved` : hasUploadedThumbnail ? "Uploaded cover selected" : "JPEG, PNG, or WebP · 5 MB maximum"}</span>
            {uploadError && <p className="form-error" role="alert">{uploadError}</p>}
          </div>
          <label className="field-label">Link type<select value={kind} onChange={(event) => setKind(event.target.value as "LINK" | "SOCIAL")}><option value="LINK">Website / portfolio</option><option value="SOCIAL">Social profile</option></select></label>
          {kind === "SOCIAL" && <label className="field-label">Social platform<select value={icon} onChange={(event) => setIcon(event.target.value)}><option value="instagram">Instagram</option><option value="linkedin">LinkedIn</option><option value="youtube">YouTube</option><option value="tiktok">TikTok</option><option value="x">X</option><option value="website">Other / website</option></select></label>}
          <label className="checkbox-field"><input type="checkbox" checked={newTab} onChange={(event) => setNewTab(event.target.checked)} /><span>Open in a new tab</span></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">{onDelete && <button type="button" className="delete-link-button" onClick={onDelete} disabled={busy || uploading}><Trash2 size={15} /> Delete link</button>}<button type="button" className="secondary-button" onClick={onClose} disabled={busy || uploading}>Cancel</button><button type="submit" className="primary-button" disabled={busy || uploading}>{uploading ? "Uploading..." : busy ? "Saving..." : link ? "Save changes" : "Add link"} <ArrowRight size={15} /></button></div>
        </form>
      </section>
    </div>
  );
}
