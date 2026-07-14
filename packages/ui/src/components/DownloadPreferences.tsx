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
}

/** Presentational download-preference controls. Props in, callbacks out; no IO. */
export const DownloadPreferences: FC<DownloadPreferencesProps> = ({
  value,
  onChange,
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
      {/* The offset only matters once lyrics are being injected. It exists because LRC timing can't be
          aligned automatically — see settings.download.lyricsOffsetHelp. */}
      {value.downloadLyrics && (
        <TextField
          type="number"
          label={t("settings.download.lyricsOffset")}
          helperText={t("settings.download.lyricsOffsetHelp")}
          value={value.lyricsOffsetMs}
          onChange={(e) => onChange({ lyricsOffsetMs: Number(e.target.value) || 0 })}
          slotProps={{ htmlInput: { step: 100 } }}
          fullWidth
        />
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
