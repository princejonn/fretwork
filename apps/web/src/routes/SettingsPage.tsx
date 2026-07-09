import { useConfig, useSuggest } from "@fretwork/api-client";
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
  Radio,
  RadioGroup,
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

  const preferredDifficulty = settings.preferredDifficulty;
  const hasRequiredInstrument = settings.instruments.some((i) => i.required);
  // Radio list, hardest first (Expert → Easy); /config returns them easy→expert.
  const difficultyRank = new Map<string, number>(
    DIFFICULTY_ORDER.map((key, i) => [key, i]),
  );
  const orderedDifficulties = [...(config.data?.difficulties ?? [])].sort(
    (a, b) => (difficultyRank.get(b.key) ?? -1) - (difficultyRank.get(a.key) ?? -1),
  );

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

      {/* Instruments */}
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
                label={t("settings.required")}
              />
              <IconButton
                size="small"
                aria-label={t("settings.remove")}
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
        {t("settings.difficulties.title")}
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 2 }}
      >
        {t("settings.difficulties.help")}
      </Typography>
      <RadioGroup
        value={preferredDifficulty ?? ""}
        onChange={(e) => update({ preferredDifficulty: e.target.value || null })}
      >
        {orderedDifficulties.map((d) => (
          <FormControlLabel
            key={d.key}
            value={d.key}
            control={<Radio />}
            label={d.label}
          />
        ))}
        {/* Empty value clears the preference (radios can't otherwise deselect). */}
        <FormControlLabel
          value=""
          control={<Radio />}
          label={t("settings.difficulties.none")}
        />
      </RadioGroup>
      {preferredDifficulty && !hasRequiredInstrument ? (
        <Typography
          variant="caption"
          color="warning.main"
          sx={{ display: "block", mt: 1 }}
        >
          {t("settings.difficulties.noInstrument")}
        </Typography>
      ) : null}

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
    </Box>
  );
};
