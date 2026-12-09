export function getInstagramEmbedUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || !/(^|\.)instagram\.com$/i.test(parsed.hostname)) {
      return null;
    }

    const match = parsed.pathname.match(/^\/(reel|p|tv)\/([a-zA-Z0-9_-]+)\/?/);
    if (!match) return null;

    return `https://www.instagram.com/${match[1]}/${match[2]}/embed/`;
  } catch {
    return null;
  }
}
