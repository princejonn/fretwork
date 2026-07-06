import { useTranslation } from "react-i18next";
import { useAudioPreview } from "../hooks/useAudioPreview";
import { PlayButton } from "./PlayButton";

export interface PreviewButtonProps {
  /** A 30s preview clip url (e.g. a provider's `previewUrl`). */
  url: string;
  size?: number;
}

/** The single 30s-preview play/pause button for a song. Owns the audio via `useAudioPreview`;
 *  renders the presentational `PlayButton`. */
export const PreviewButton = ({ url, size }: PreviewButtonProps) => {
  const { t } = useTranslation();
  const { state, progress, toggle } = useAudioPreview(url);
  return (
    <PlayButton
      state={state}
      progress={progress}
      onToggle={toggle}
      size={size}
      label={state === "playing" ? t("listen.pause") : t("listen.play")}
    />
  );
};
