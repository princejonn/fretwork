import type { SongPreviewResponse } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import { Song, SongLink } from "../../../proteus/postgres/entities/index.js";
import { pickPreview } from "../../../utils/pick-preview.js";
import { DISPLAY_PROVIDERS } from "../../../utils/providers.js";

/** The lean preview payload for one song — title/art + the server-picked preview clip + provider.
 *  null when the song is unknown or has no preview. Deliberately narrow: the audio player asks for a
 *  song id and gets exactly what it needs, so preview urls stay out of the list/detail responses. */
export const songPreviewById = async (
  source: IProteusSession,
  id: string,
): Promise<SongPreviewResponse | null> => {
  const song = await source.repository(Song).findOne({ id });
  if (!song) return null;

  const links = await source.repository(SongLink).find({
    songId: id,
    status: "matched",
    provider: { $in: [...DISPLAY_PROVIDERS] },
  });
  const preview = pickPreview(links);
  if (!preview) return null;

  return {
    title: song.name,
    subtitle: song.artistCredit,
    imageUrl: song.artUrl,
    url: preview.url,
    provider: preview.provider,
  };
};
