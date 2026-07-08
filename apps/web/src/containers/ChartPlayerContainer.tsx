import { ChartPlayer, useChartPlayer } from "@fretwork/ui";
import { useTranslation } from "react-i18next";

/** Renders the app-wide chart-preview overlay (modal ⟷ corner mini) from the chart player, or nothing
 *  when idle. Mounted once at the app root (outside the router) so it survives navigation, exactly
 *  like the MiniPlayer — and mutually exclusive with it. */
export const ChartPlayerContainer = () => {
  const { t } = useTranslation();
  const { current, mode, loading, close, toggleMode, setMode } = useChartPlayer();
  if (!current && !loading) return null;

  return (
    <ChartPlayer
      sngUrl={current?.sngUrl}
      instrument={current?.instrument}
      difficulty={current?.difficulty}
      title={current?.title}
      subtitle={current?.subtitle}
      mode={mode}
      onToggleMode={toggleMode}
      onClose={close}
      onBackdropClick={() => setMode("mini")}
      expandLabel={t("player.expand")}
      collapseLabel={t("player.collapse")}
      closeLabel={t("player.close")}
      errorLabel={t("player.previewError")}
    />
  );
};
