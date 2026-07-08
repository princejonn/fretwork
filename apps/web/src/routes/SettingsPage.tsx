import { useAllAuthors, useConfig } from "@fretwork/api-client";
import type { InstrumentPref } from "@fretwork/platform";
import { InstrumentIcon, SortableList } from "@fretwork/ui";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import {
  Autocomplete,
  Box,
  Chip,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSettings } from "../hooks/use-settings";

export const SettingsPage = () => {
  const { t } = useTranslation();
  const { settings, update } = useSettings();
  const config = useConfig();

  const allInstruments = config.data?.instruments ?? [];
  const instrumentByKey = new Map(allInstruments.map((i) => [i.key, i]));
  const addedKeys = new Set(settings.instruments.map((i) => i.key));
  const available = allInstruments.filter((i) => !addedKeys.has(i.key));

  const setInstruments = (instruments: InstrumentPref[]) => update({ instruments });
  const addInstrument = (key: string) =>
    setInstruments([...settings.instruments, { key, required: false }]);
  const removeInstrument = (key: string) =>
    setInstruments(settings.instruments.filter((i) => i.key !== key));
  const toggleRequired = (key: string) =>
    setInstruments(
      settings.instruments.map((i) =>
        i.key === key ? { ...i, required: !i.required } : i,
      ),
    );

  const allDifficulties = config.data?.difficulties ?? [];
  const requiredDifficulties = settings.requiredDifficulties;
  const hasRequiredInstrument = settings.instruments.some((i) => i.required);
  const toggleDifficulty = (key: string) =>
    update({
      requiredDifficulties: requiredDifficulties.includes(key)
        ? requiredDifficulties.filter((d) => d !== key)
        : [...requiredDifficulties, key],
    });

  const [authorInput, setAuthorInput] = useState("");
  // The complete author list, cached server-side + loaded once; the Autocomplete filters/scrolls it
  // client-side (no per-keystroke round-trips).
  const authorsQuery = useAllAuthors();
  const addedAuthorIds = new Set(settings.authorPriority.map((a) => a.id));
  // Keep chartCount + isOfficial for the option display; official first (Harmonix, Neversoft, …),
  // then community. groupBy needs the array pre-sorted so the groups stay contiguous.
  const authorOptions = (authorsQuery.data ?? [])
    .filter((a) => !addedAuthorIds.has(a.id))
    .sort(
      (a, b) =>
        Number(b.isOfficial) - Number(a.isOfficial) || b.chartCount - a.chartCount,
    );
  const addAuthor = (a: { id: string; name: string; isOfficial: boolean }) =>
    update({
      authorPriority: [
        ...settings.authorPriority,
        { id: a.id, name: a.name, official: a.isOfficial },
      ],
    });
  const removeAuthor = (id: string) =>
    update({ authorPriority: settings.authorPriority.filter((a) => a.id !== id) });

  return (
    <Box sx={{ maxWidth: 720, mx: "auto" }}>
      <Typography
        variant="h4"
        sx={{ mb: 4, fontWeight: 700 }}
      >
        {t("nav.settings", { defaultValue: "Settings" })}
      </Typography>

      {/* Instruments */}
      <Typography
        variant="h6"
        sx={{ fontWeight: 700 }}
      >
        {t("settings.instruments.title", { defaultValue: "Instruments" })}
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 2 }}
      >
        {t("settings.instruments.help", {
          defaultValue:
            "The instruments you play, in priority order. Toggle “required” to only see songs charted for that instrument.",
        })}
      </Typography>
      {available.length > 0 ? (
        <Stack
          direction="row"
          sx={{ flexWrap: "wrap", gap: 1, mb: 2 }}
        >
          {available.map((i) => (
            <Chip
              key={i.key}
              label={i.label}
              icon={<AddIcon />}
              variant="outlined"
              onClick={() => addInstrument(i.key)}
            />
          ))}
        </Stack>
      ) : null}
      <SortableList
        items={settings.instruments.map((i) => ({ id: i.key, ...i }))}
        onReorder={(items) =>
          setInstruments(items.map(({ key, required }) => ({ key, required })))
        }
        renderItem={(item) => {
          const meta = instrumentByKey.get(item.key);
          return (
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ alignItems: "center" }}
            >
              <InstrumentIcon
                iconUrl={meta?.iconUrl}
                label={meta?.label ?? item.key}
              />
              <Typography sx={{ flex: 1, minWidth: 0 }}>
                {meta?.label ?? item.key}
              </Typography>
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={item.required}
                    onChange={() => toggleRequired(item.key)}
                  />
                }
                label={t("settings.required", { defaultValue: "Required" })}
              />
              <IconButton
                size="small"
                aria-label={t("settings.remove", { defaultValue: "Remove" })}
                onClick={() => removeInstrument(item.key)}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Stack>
          );
        }}
      />

      {/* Required difficulties */}
      <Typography
        variant="h6"
        sx={{ fontWeight: 700, mt: 5 }}
      >
        {t("settings.difficulties.title", { defaultValue: "Required difficulties" })}
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 2 }}
      >
        {t("settings.difficulties.help", {
          defaultValue:
            "Difficulty tiers you need charted. A chart only qualifies when every one of your required instruments charts each tier you pick here — so requiring “Hard” hides a song whose required instrument is expert-only (you couldn’t play it on Hard). This applies only alongside a required instrument above.",
        })}
      </Typography>
      <Stack
        direction="row"
        sx={{ flexWrap: "wrap", gap: 1 }}
      >
        {allDifficulties.map((d) => {
          const selected = requiredDifficulties.includes(d.key);
          return (
            <Chip
              key={d.key}
              label={d.label}
              color={selected ? "primary" : "default"}
              variant={selected ? "filled" : "outlined"}
              onClick={() => toggleDifficulty(d.key)}
            />
          );
        })}
      </Stack>
      {requiredDifficulties.length > 0 && !hasRequiredInstrument ? (
        <Typography
          variant="caption"
          color="warning.main"
          sx={{ display: "block", mt: 1 }}
        >
          {t("settings.difficulties.noInstrument", {
            defaultValue:
              "Mark an instrument “required” above for this to take effect — difficulties are checked on your required instruments.",
          })}
        </Typography>
      ) : null}

      {/* Authors */}
      <Typography
        variant="h6"
        sx={{ fontWeight: 700, mt: 5 }}
      >
        {t("settings.authors.title", { defaultValue: "Author priority" })}
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 2 }}
      >
        {t("settings.authors.help", {
          defaultValue:
            "Search for charters and add them; drag to set the order we prefer when downloading.",
        })}
      </Typography>
      <Autocomplete
        options={authorOptions}
        getOptionLabel={(o) => o.name}
        getOptionKey={(o) => o.id}
        groupBy={(o) =>
          o.isOfficial
            ? t("settings.authors.official", { defaultValue: "Official" })
            : t("settings.authors.community", { defaultValue: "Community" })
        }
        loading={authorsQuery.isFetching}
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
                    count: o.chartCount,
                    defaultValue: "{{count}} charts",
                  })}
                </Typography>
              </Box>
            </Box>
          );
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label={t("settings.authors.search", { defaultValue: "Add a charter…" })}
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
            <IconButton
              size="small"
              aria-label={t("settings.remove", { defaultValue: "Remove" })}
              onClick={() => removeAuthor(a.id)}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        )}
      />
    </Box>
  );
};
