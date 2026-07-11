import { FormControlLabel, Stack, Switch, TextField } from "@mui/material";
import type { FC } from "react";
import { useTranslation } from "react-i18next";

/** Download preferences (desktop). Mirrors the fields the download service reads at fetch time. */
export interface DownloadPreferencesValue {
  /** Download the (large) background video when a chart has one. */
  downloadVideos: boolean;
  /** Save as a single `.sng` file (true) or an extracted chart folder (false). */
  isSng: boolean;
  /** Naming template for the downloaded folder/file, e.g. `{artist} - {name} ({charter})`. */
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
      <FormControlLabel
        control={
          <Switch
            checked={value.isSng}
            onChange={(e) => onChange({ isSng: e.target.checked })}
          />
        }
        label={t("settings.download.sng")}
      />
      {/* Only meaningful for a chart FOLDER — a single .sng file needs no folder name. */}
      {!value.isSng && (
        <TextField
          label={t("settings.download.folderName")}
          helperText={t("settings.download.folderNameHelp")}
          value={value.chartFolderName}
          onChange={(e) => onChange({ chartFolderName: e.target.value })}
          fullWidth
        />
      )}
    </Stack>
  );
};
