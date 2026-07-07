// The 30s preview to surface: Apple's clip first (most reliable), then Deezer, then any provider
// that has one. Mirrors the client's old selection — now server-side so the client never picks.
const PREVIEW_PRIORITY = ["appleMusic", "deezer"];

/** Pick the one preview (url + provider) for a song from its links, or null when none has a preview. */
export const pickPreview = (
  links: { provider: string; previewUrl: string | null }[],
): { url: string; provider: string } | null => {
  for (const provider of PREVIEW_PRIORITY) {
    const hit = links.find((l) => l.provider === provider && l.previewUrl);
    if (hit?.previewUrl) return { url: hit.previewUrl, provider: hit.provider };
  }
  const any = links.find((l) => l.previewUrl);
  return any?.previewUrl ? { url: any.previewUrl, provider: any.provider } : null;
};
