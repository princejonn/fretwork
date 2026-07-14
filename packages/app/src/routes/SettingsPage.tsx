import { useConfig, useSuggest } from "@fretwork/api-client";
import { LYRICS_ENABLED } from "@fretwork/platform";
import {
  DownloadPreferences,
  InstrumentPreferences,
  LibraryFolders,
  SortableList,
  type InstrumentChoice,
} from "@fretwork/ui";
import CloseIcon from "@mui/icons-material/Close";
import {
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { DIFFICULTY_ORDER, type SuggestItem } from "@fretwork/contract";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSettings } from "../hooks/use-settings";
import { useDebounced } from "../hooks/use-debounced";
import { useDesktopSettings } from "../hooks/use-desktop-settings";
import { usePlatform } from "../platform/platform-context";

export const SettingsPage = () => {
  const { t } = useTranslation();
  const { settings, update, reset } = useSettings();
  const { libraryScanner } = usePlatform();
  const config = useConfig();
  // Native desktop settings — only present when the host injects `desktopSettings` (desktop, not web).
  const desktop = useDesktopSettings();
  const [confirmReset, setConfirmReset] = useState(false);

  // Reset all settings to defaults (clears library folders + prefs) and, on desktop, wipes the library
  // scan cache so the next scan is a clean cold read.
  const handleReset = async () => {
    reset();
    await libraryScanner?.clearCache();
    setConfirmReset(false);
  };

  const allInstruments = config.data?.instruments ?? [];
  const instrumentByKey = new Map(allInstruments.map((i) => [i.key, i]));
  const allDifficulties = config.data?.difficulties ?? [];
  const difficultyByKey = new Map(allDifficulties.map((d) => [d.key, d]));
  const difficultyRank = new Map<string, number>(
    DIFFICULTY_ORDER.map((key, i) => [key, i]),
  );
  // The tier add-chips are offered hardest-first (Expert → Easy); /config returns them easy→expert.
  const difficultyVocab = [...allDifficulties]
    .sort((a, b) => (difficultyRank.get(b.key) ?? -1) - (difficultyRank.get(a.key) ?? -1))
    .map((d) => ({ key: d.key, label: d.label }));

  const addedKeys = new Set(settings.instruments.map((i) => i.key));
  const availableInstruments = allInstruments
    .filter((i) => !addedKeys.has(i.key))
    .map((i) => ({ key: i.key, label: i.label, iconUrl: i.iconUrl }));

  // Bind stored prefs → the editor's view-model (labels/icons come from /config).
  const instrumentChoices: InstrumentChoice[] = settings.instruments.map((i) => ({
    key: i.key,
    label: instrumentByKey.get(i.key)?.label ?? i.key,
    iconUrl: instrumentByKey.get(i.key)?.iconUrl ?? null,
    required: i.required,
    difficulties: i.difficulties.map((d) => ({
      key: d.key,
      label: difficultyByKey.get(d.key)?.label ?? d.key,
      required: d.required,
    })),
  }));

  // …and back: strip the display labels, keep the stored shape.
  const onInstrumentsChange = (choices: InstrumentChoice[]) =>
    update({
      instruments: choices.map((c) => ({
        key: c.key,
        required: c.required,
        difficulties: c.difficulties.map((d) => ({ key: d.key, required: d.required })),
      })),
    });

  const [authorInput, setAuthorInput] = useState("");
  // DB-backed typeahead (≥2 chars, debounced) — same /suggest endpoint the search page uses.
  const debouncedAuthor = useDebounced(authorInput, 250);
  const authorsQuery = useSuggest("author", debouncedAuthor);
  const addedAuthorIds = new Set(settings.authorPriority.map((a) => a.id));
  // Drop already-added authors; official first (Harmonix, Neversoft, …) then community — groupBy needs
  // the array pre-sorted so the groups stay contiguous.
  const authorOptions = (authorsQuery.data ?? [])
    .filter((a) => !addedAuthorIds.has(a.id))
    .sort((a, b) => Number(b.official) - Number(a.official) || b.songs - a.songs);
  const addAuthor = (a: SuggestItem) =>
    update({
      authorPriority: [
        ...settings.authorPriority,
        { id: a.id, name: a.name, official: a.official },
      ],
    });
  const removeAuthor = (id: string) =>
    update({ authorPriority: settings.authorPriority.filter((a) => a.id !== id) });
  const toggleAuthorRequired = (id: string) =>
    update({
      authorPriority: settings.authorPriority.map((a) =>
        a.id === id ? { ...a, required: !a.required } : a,
      ),
    });

  return (
    <Box sx={{ maxWidth: 720, mx: "auto" }}>
      <Typography
        variant="h4"
        sx={{ mb: 4, fontWeight: 700 }}
      >
        {t("nav.settings")}
      </Typography>

      {/* Instruments — each carries its own per-instrument difficulty prefs (expand a row). */}
      <Typography
        variant="h6"
        sx={{ fontWeight: 700 }}
      >
        {t("settings.instruments.title")}
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 2 }}
      >
        {t("settings.instruments.help")}
      </Typography>
      <InstrumentPreferences
        instruments={instrumentChoices}
        availableInstruments={availableInstruments}
        allDifficulties={difficultyVocab}
        onChange={onInstrumentsChange}
      />

      {/* Authors */}
      <Typography
        variant="h6"
        sx={{ fontWeight: 700, mt: 5 }}
      >
        {t("settings.authors.title")}
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 2 }}
      >
        {t("settings.authors.help")}
      </Typography>
      <Autocomplete
        options={authorOptions}
        filterOptions={(x) => x}
        getOptionLabel={(o) => o.name}
        getOptionKey={(o) => o.id}
        groupBy={(o) =>
          o.official ? t("settings.authors.official") : t("settings.authors.community")
        }
        loading={authorsQuery.isFetching && debouncedAuthor.trim().length >= 2}
        noOptionsText={
          debouncedAuthor.trim().length < 2
            ? t("search.typeToSearch")
            : t("browse.noMatches")
        }
        value={null}
        inputValue={authorInput}
        onInputChange={(_, v) => setAuthorInput(v)}
        onChange={(_, value) => {
          if (value) {
            addAuthor(value);
            setAuthorInput("");
          }
        }}
        renderOption={(props, o) => {
          const { key, ...rest } = props;
          return (
            <Box
              component="li"
              key={key}
              {...rest}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  width: "100%",
                  gap: 2,
                }}
              >
                <span>{o.name}</span>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ flexShrink: 0 }}
                >
                  {t("settings.authors.chartCount", {
                    count: o.songs,
                  })}
                </Typography>
              </Box>
            </Box>
          );
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label={t("settings.authors.search")}
          />
        )}
        sx={{ mb: 2 }}
      />
      <SortableList
        items={settings.authorPriority}
        onReorder={(authorPriority) => update({ authorPriority })}
        renderItem={(a) => (
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center" }}
          >
            <Typography sx={{ flex: 1, minWidth: 0 }}>{a.name}</Typography>
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={a.required ?? false}
                  onChange={() => toggleAuthorRequired(a.id)}
                />
              }
              label={t("settings.required")}
            />
            <IconButton
              size="small"
              aria-label={t("settings.remove")}
              onClick={() => removeAuthor(a.id)}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        )}
      />

      {/* Browsing — global toggles (grows as more land). */}
      <Typography
        variant="h6"
        sx={{ fontWeight: 700, mt: 5 }}
      >
        {t("settings.browsing.title")}
      </Typography>
      <FormControlLabel
        sx={{ mt: 1 }}
        control={
          <Switch
            checked={settings.showAllInBrowse}
            onChange={() => update({ showAllInBrowse: !settings.showAllInBrowse })}
          />
        }
        label={t("settings.browsing.showAll")}
      />
      <Typography
        variant="body2"
        color="text.secondary"
      >
        {t("settings.browsing.showAllHelp")}
      </Typography>

      {/* Native desktop settings — library folders + download prefs. The data lives in the same
          localStorage settings as everything else; only the folder picker is native, so the section is
          gated on the desktop-only `fileSystem` capability (absent on web). */}
      {desktop.available && (
        <>
          <Typography
            variant="h6"
            sx={{ fontWeight: 700, mt: 5 }}
          >
            {t("settings.library.title")}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 2 }}
          >
            {t("settings.library.help")}
          </Typography>
          <LibraryFolders
            folders={settings.libraryFolders}
            onAdd={() => void desktop.addFolder()}
            onRemove={desktop.removeFolder}
            onSetDefault={desktop.setDefaultFolder}
          />

          <Typography
            variant="h6"
            sx={{ fontWeight: 700, mt: 5 }}
          >
            {t("settings.download.title")}
          </Typography>
          <Box sx={{ mt: 2 }}>
            <DownloadPreferences
              value={{
                downloadVideos: settings.downloadVideos,
                downloadLyrics: settings.downloadLyrics,
                lyricsOffsetMs: settings.lyricsOffsetMs,
                chartFolderName: settings.chartFolderName,
              }}
              onChange={(patch) => update(patch)}
              lyricsEnabled={LYRICS_ENABLED}
            />
          </Box>
        </>
      )}

      <Typography
        variant="h6"
        sx={{ fontWeight: 700, mt: 5, color: "error.main" }}
      >
        {t("settings.reset.title")}
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mt: 1, mb: 2 }}
      >
        {t("settings.reset.help")}
      </Typography>
      <Button
        variant="outlined"
        color="error"
        onClick={() => setConfirmReset(true)}
      >
        {t("settings.reset.action")}
      </Button>

      <Dialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
      >
        <DialogTitle>{t("settings.reset.confirmTitle")}</DialogTitle>
        <DialogContent>
          <DialogContentText>{t("settings.reset.confirmBody")}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmReset(false)}>
            {t("settings.reset.cancel")}
          </Button>
          <Button
            color="error"
            onClick={() => void handleReset()}
          >
            {t("settings.reset.action")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
