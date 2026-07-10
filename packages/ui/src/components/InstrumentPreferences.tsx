import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
  Box,
  Chip,
  Collapse,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import { useState, type FC } from "react";
import { useTranslation } from "react-i18next";
import { InstrumentIcon } from "./InstrumentIcon";
import { SortableList } from "./SortableList";

// The per-instrument difficulty editor: each instrument you add carries its OWN ordered difficulty
// tiers, each optionally "required". Difficulty is a child of instrument, not a global list.
// Presentational — the container binds settings ↔ view-model + owns persistence.

/** One difficulty tier under an instrument: ordered (preference) + a required (hard-filter) flag. */
export interface DifficultyChoice {
  key: string;
  label: string;
  required: boolean;
}

/** An instrument the user plays: required flag + its own ordered difficulty preferences. */
export interface InstrumentChoice {
  key: string;
  label: string;
  iconUrl?: string | null;
  required: boolean;
  difficulties: DifficultyChoice[];
}

export interface InstrumentPreferencesProps {
  instruments: InstrumentChoice[];
  /** Instruments not yet added, for the add-chip row. */
  availableInstruments: Array<{ key: string; label: string; iconUrl?: string | null }>;
  /** Every difficulty tier, hardest-first — used to offer the not-yet-added tiers per instrument. */
  allDifficulties: Array<{ key: string; label: string }>;
  onChange: (instruments: InstrumentChoice[]) => void;
}

export const InstrumentPreferences: FC<InstrumentPreferencesProps> = ({
  instruments,
  availableInstruments,
  allDifficulties,
  onChange,
}) => {
  const { t } = useTranslation();
  // Collapsed one-liner summarising an instrument's difficulty prefs.
  const summarise = (difficulties: DifficultyChoice[]): string =>
    difficulties.length === 0
      ? t("settings.difficulties.any")
      : difficulties
          .map((d) =>
            d.required
              ? t("settings.difficulties.tierRequired", { label: d.label })
              : d.label,
          )
          .join(" · ");

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggleExpanded = (key: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const patch = (key: string, fields: Partial<InstrumentChoice>) =>
    onChange(instruments.map((i) => (i.key === key ? { ...i, ...fields } : i)));

  const addInstrument = (opt: (typeof availableInstruments)[number]) => {
    onChange([...instruments, { ...opt, required: false, difficulties: [] }]);
    setExpanded((prev) => new Set(prev).add(opt.key));
  };

  return (
    <Stack spacing={2}>
      {availableInstruments.length > 0 ? (
        <Stack
          direction="row"
          sx={{ flexWrap: "wrap", gap: 1 }}
        >
          {availableInstruments.map((opt) => (
            <Chip
              key={opt.key}
              label={opt.label}
              icon={<AddIcon />}
              variant="outlined"
              onClick={() => addInstrument(opt)}
            />
          ))}
        </Stack>
      ) : null}

      <SortableList
        items={instruments.map((i) => ({ id: i.key, ...i }))}
        onReorder={(items) => onChange(items.map(({ id: _id, ...rest }) => rest))}
        renderItem={(inst) => {
          const isOpen = expanded.has(inst.key);
          const addedTiers = new Set(inst.difficulties.map((d) => d.key));
          const availableTiers = allDifficulties.filter((d) => !addedTiers.has(d.key));

          const setDifficulties = (difficulties: DifficultyChoice[]) =>
            patch(inst.key, { difficulties });

          return (
            <Box>
              {/* The row itself (icon · name + summary · required · expand · remove). */}
              <Stack
                direction="row"
                spacing={1.5}
                sx={{ alignItems: "center" }}
              >
                <InstrumentIcon
                  iconUrl={inst.iconUrl}
                  label={inst.label}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>
                    {inst.label}
                  </Typography>
                  {/* The summary is only a stand-in for the collapsed list — hide it once expanded so
                      the row "drops down" into the full editor instead of showing both. */}
                  {!isOpen ? (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      noWrap
                      sx={{ display: "block" }}
                    >
                      {summarise(inst.difficulties)}
                    </Typography>
                  ) : null}
                </Box>
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={inst.required}
                      onChange={() => patch(inst.key, { required: !inst.required })}
                    />
                  }
                  label={t("settings.required")}
                />
                <IconButton
                  size="small"
                  aria-label={t("settings.difficulties.edit")}
                  onClick={() => toggleExpanded(inst.key)}
                >
                  <ExpandMoreIcon
                    fontSize="small"
                    sx={{
                      transform: isOpen ? "rotate(180deg)" : "none",
                      transition: (theme) => theme.transitions.create("transform"),
                    }}
                  />
                </IconButton>
                <IconButton
                  size="small"
                  aria-label={t("settings.remove")}
                  onClick={() => onChange(instruments.filter((i) => i.key !== inst.key))}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Stack>

              {/* Nested difficulty editor — same add/sort/required/remove pattern, one level down.
                  unmountOnExit so a collapsed row's tier switches/handles aren't left in the tab order. */}
              <Collapse
                in={isOpen}
                unmountOnExit
              >
                <Box sx={{ pl: 6, pr: 1, pt: 1, pb: 1.5 }}>
                  <Typography
                    variant="overline"
                    color="text.secondary"
                    sx={{ display: "block", mb: 1 }}
                  >
                    {t("settings.difficulties.preferred")}
                  </Typography>
                  {availableTiers.length > 0 ? (
                    <Stack
                      direction="row"
                      sx={{ flexWrap: "wrap", gap: 1, mb: 1 }}
                    >
                      {availableTiers.map((tier) => (
                        <Chip
                          key={tier.key}
                          size="small"
                          label={tier.label}
                          icon={<AddIcon />}
                          variant="outlined"
                          onClick={() =>
                            setDifficulties([
                              ...inst.difficulties,
                              { ...tier, required: false },
                            ])
                          }
                        />
                      ))}
                    </Stack>
                  ) : null}
                  {inst.difficulties.length === 0 ? (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      {t("settings.difficulties.anyHint")}
                    </Typography>
                  ) : (
                    <SortableList
                      items={inst.difficulties.map((d) => ({ id: d.key, ...d }))}
                      onReorder={(items) =>
                        setDifficulties(items.map(({ id: _id, ...rest }) => rest))
                      }
                      renderItem={(tier) => (
                        <Stack
                          direction="row"
                          spacing={1.5}
                          sx={{ alignItems: "center" }}
                        >
                          <Typography sx={{ flex: 1, minWidth: 0 }}>
                            {tier.label}
                          </Typography>
                          <FormControlLabel
                            control={
                              <Switch
                                size="small"
                                checked={tier.required}
                                onChange={() =>
                                  setDifficulties(
                                    inst.difficulties.map((d) =>
                                      d.key === tier.key
                                        ? { ...d, required: !d.required }
                                        : d,
                                    ),
                                  )
                                }
                              />
                            }
                            label={t("settings.required")}
                          />
                          <IconButton
                            size="small"
                            aria-label={t("settings.remove")}
                            onClick={() =>
                              setDifficulties(
                                inst.difficulties.filter((d) => d.key !== tier.key),
                              )
                            }
                          >
                            <CloseIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                      )}
                    />
                  )}
                </Box>
              </Collapse>
            </Box>
          );
        }}
      />
    </Stack>
  );
};
