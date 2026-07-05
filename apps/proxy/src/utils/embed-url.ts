/**
 * The client renders a provider's embed as an iframe — the real track (30s preview, no login).
 * Deezer's is built from the track id; Apple Music's is a host-swap of its `music.apple.com` link.
 * iTunes Store links (purchase) have no embed. The proxy computes this from the stored SongLink so
 * the client never hard-codes provider URLs.
 */
export const embedUrl = (link: {
  provider: string;
  url: string | null;
  externalId: string | null;
}): string | null => {
  if (!link.url) return null;
  if (link.provider === "deezer" && link.externalId)
    return `https://widget.deezer.com/widget/dark/track/${link.externalId}`;
  if (link.provider === "appleMusic")
    return link.url.replace("music.apple.com", "embed.music.apple.com");
  return null;
};
