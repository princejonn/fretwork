import { MiniPlayer, usePlayer } from "@fretwork/ui";
import { useTranslation } from "react-i18next";

/** Renders the persistent MiniPlayer from the app-wide player, or nothing when idle. Mounted once at
 *  the app root (outside the router) so it survives navigation. `bottomOffset` lifts it above the
 *  download status widget when both are shown. */
export const MiniPlayerContainer = ({ bottomOffset = 0 }: { bottomOffset?: number }) => {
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
      playLabel={t("listen.play")}
      pauseLabel={t("listen.pause")}
      closeLabel={t("player.close")}
      bottomOffset={bottomOffset}
    />
  );
};
