import { MiniPlayer, usePlayer } from "@fretwork/ui";
import { useTranslation } from "react-i18next";

/** Renders the persistent MiniPlayer from the app-wide player, or nothing when idle. Mounted once at
 *  the app root (outside the router) so it survives navigation. */
export const MiniPlayerContainer = () => {
  const { t } = useTranslation();
  const { current, state, progress, toggle, close } = usePlayer();
  if (!current) return null;

  return (
    <MiniPlayer
      title={current.title}
      subtitle={current.subtitle}
      imageUrl={current.imageUrl}
      provider={current.provider}
      playState={state}
      progress={progress}
      onToggle={toggle}
      onClose={close}
      playLabel={t("listen.play", { defaultValue: "Play" })}
      pauseLabel={t("listen.pause", { defaultValue: "Pause" })}
      closeLabel={t("player.close", { defaultValue: "Close" })}
    />
  );
};
