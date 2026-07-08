import type { ChartLike } from "@fretwork/platform";
import { SongCard, usePlayer } from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { useSongCardChart } from "../hooks/use-song-card-chart";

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
  /** The song is already in the user's library (desktop scan) — shows a badge, hides the checkbox. */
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
  inLibrary = false,
}: SongCardContainerProps) => {
  const { t } = useTranslation();
  const { current, state, progress, play } = usePlayer();
  const cardChart = useSongCardChart();
  const isCurrent = current?.id === id;
  const { instruments, difficulty, difficultyLabel } = cardChart(charts ?? []);

  return (
    <SongCard
      title={title}
      subtitle={subtitle}
      imageUrl={imageUrl}
      instruments={instruments}
      difficulty={difficulty}
      difficultyLabel={difficultyLabel}
      instrumentsLabel={t("song.instruments", {
        defaultValue: "Instrument difficulty and intensity",
      })}
      playable={hasPreview}
      playState={isCurrent ? state : "idle"}
      progress={isCurrent ? progress : 0}
      onOpen={onOpen}
      onToggle={hasPreview ? () => play(id) : undefined}
      playLabel={t("listen.play", { defaultValue: "Play" })}
      pauseLabel={t("listen.pause", { defaultValue: "Pause" })}
      selectable={selectable}
      selected={selected}
      onSelectChange={onSelectChange}
      selectLabel={t("song.select", { defaultValue: "Select for download" })}
      inLibrary={inLibrary}
      inLibraryLabel={t("song.inLibrary", { defaultValue: "In your library" })}
    />
  );
};
