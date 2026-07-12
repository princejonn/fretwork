import type { ChartLike } from "@fretwork/platform";
import { SongCard, usePlayer } from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { useSongCardChart } from "../hooks/use-song-card-chart";
import { useInstalledLibrary } from "../library/LibraryProvider";

export interface SongCardContainerProps {
  id: string;
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  /** The song's charts (narrow list-endpoint charts or full `SongChart`s). The container derives the
   *  auto-pick chart's tiered instruments + difficulty badge from them under the user's settings. */
  charts?: ChartLike[];
  /** Whether the song has a 30s preview (`song.hasPreview`) — shows the play control. */
  hasPreview?: boolean;
  onOpen?: () => void;
  /** Bulk-download selection (off unless a page enables selection mode). */
  selectable?: boolean;
  selected?: boolean;
  onSelectChange?: (selected: boolean) => void;
  /** Force the "in your library" badge on/off. Omit to derive it from the local library scan
   *  (`isSongOwned` over the song's charts) — false everywhere on web (no scanner). */
  inLibrary?: boolean;
}

/** Binds a {@link SongCard} to the app-wide player, the settings-based chart pick (instruments +
 *  difficulty), and (optional) bulk-select / library state. The player only needs the song id — it
 *  resolves the preview itself. */
export const SongCardContainer = ({
  id,
  title,
  subtitle,
  imageUrl,
  charts,
  hasPreview = false,
  onOpen,
  selectable = false,
  selected = false,
  onSelectChange,
  inLibrary,
}: SongCardContainerProps) => {
  const { t } = useTranslation();
  const { current, state, progress, play } = usePlayer();
  const { isSongOwned } = useInstalledLibrary();
  const cardChart = useSongCardChart();
  const isCurrent = current?.id === id;
  // Derive ownership from the local scan unless the caller forces it (bulk-select flows). Pass the id
  // so the server-resolved (trigram-tail) matches count, not just the inline chart-key match.
  const owned = inLibrary ?? isSongOwned({ id, charts });
  const { instruments, difficulty, difficultyLabel, author, authorLabel, authorByLabel } =
    cardChart(charts ?? []);

  return (
    <SongCard
      title={title}
      subtitle={subtitle}
      imageUrl={imageUrl}
      instruments={instruments}
      difficulty={difficulty}
      difficultyLabel={difficultyLabel}
      instrumentsLabel={t("song.instruments")}
      author={author}
      authorLabel={authorLabel}
      authorByLabel={authorByLabel}
      playable={hasPreview}
      playState={isCurrent ? state : "idle"}
      progress={isCurrent ? progress : 0}
      onOpen={onOpen}
      onToggle={hasPreview ? () => play(id) : undefined}
      playLabel={t("listen.play")}
      pauseLabel={t("listen.pause")}
      selectable={selectable}
      selected={selected}
      onSelectChange={onSelectChange}
      selectLabel={t("song.select")}
      inLibrary={owned}
      inLibraryLabel={t("song.inLibrary")}
    />
  );
};
