import {
  FormControlLabel,
  FormHelperText,
  Stack,
  Switch,
  TextField,
} from "@mui/material";
import type { FC } from "react";
import { useTranslation } from "react-i18next";

/** Download preferences (desktop). Mirrors the fields the download service reads at fetch time.
 *  Charts are always extracted to a FOLDER — there's deliberately no "keep as a single .sng" option,
 *  since an opaque archive can't be extended (lyrics injection, and whatever comes next). */
export interface DownloadPreferencesValue {
  /** Download the (large) background video when a chart has one. */
  downloadVideos: boolean;
  /** Add synced lyrics (LRCLIB) to a chart that has none. */
  downloadLyrics: boolean;
  /** Shift injected lyrics by this many ms (positive = later). Only meaningful with `downloadLyrics`. */
  lyricsOffsetMs: number;
  /** Naming template for the downloaded folder, e.g. `{artist} - {name} ({charter})`. */
  chartFolderName: string;
}

export interface DownloadPreferencesProps {
  value: DownloadPreferencesValue;
  onChange: (patch: Partial<DownloadPreferencesValue>) => void;
  /** Show the lyrics controls. Off by default — lyrics injection is PARKED (the words land seconds early
   *  and there's no automatic fix yet), so the app passes `LYRICS_ENABLED`. */
  lyricsEnabled?: boolean;
}

/** Presentational download-preference controls. Props in, callbacks out; no IO. */
export const DownloadPreferences: FC<DownloadPreferencesProps> = ({
  value,
  onChange,
  lyricsEnabled = false,
}) => {
  const { t } = useTranslation();
  return (
    <Stack spacing={1.5}>
      <FormControlLabel
        control={
          <Switch
            checked={value.downloadVideos}
            onChange={(e) => onChange({ downloadVideos: e.target.checked })}
          />
        }
        label={t("settings.download.videos")}
      />
      {/* Lyrics injection is PARKED: the words land seconds early (LRC is timed to the commercial
          recording, not the chart's audio) and there is no automatic correction yet, so we expose
          nothing rather than something wrong. Re-appears with the crowd-sourced calibration. */}
      {lyricsEnabled && (
        <>
          <div>
            <FormControlLabel
              control={
                <Switch
                  checked={value.downloadLyrics}
                  onChange={(e) => onChange({ downloadLyrics: e.target.checked })}
                />
              }
              label={t("settings.download.lyrics")}
            />
            <FormHelperText>{t("settings.download.lyricsHelp")}</FormHelperText>
          </div>
          <TextField
            type="number"
            label={t("settings.download.lyricsOffset")}
            helperText={t("settings.download.lyricsOffsetHelp")}
            value={value.lyricsOffsetMs}
            onChange={(e) => onChange({ lyricsOffsetMs: Number(e.target.value) || 0 })}
            slotProps={{ htmlInput: { step: 100 } }}
            fullWidth
          />
        </>
      )}
      <TextField
        label={t("settings.download.folderName")}
        helperText={t("settings.download.folderNameHelp")}
        value={value.chartFolderName}
        onChange={(e) => onChange({ chartFolderName: e.target.value })}
        fullWidth
      />
    </Stack>
  );
};
