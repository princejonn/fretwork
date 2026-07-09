import {
  ButtonBase,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  useMediaQuery,
} from "@mui/material";
import { useTranslation } from "react-i18next";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export interface LetterBarProps {
  /** The active letter (A–Z), or null when no letter filter is applied. */
  value: string | null;
  /** A letter to filter by, or null to clear (also fired when the active letter is tapped again). */
  onChange: (letter: string | null) => void;
}

/** An A–Z quick-filter. When the viewport is tall + wide enough it's a fixed vertical rail pinned to
 *  the right edge (iOS-scrubber style, `position: fixed` so it floats regardless of where it's
 *  mounted); otherwise it collapses to an inline dropdown to sit beside the other filters.
 *  Presentational — it just reports the picked letter; the page maps it to the browse query. */
export const LetterBar = ({ value, onChange }: LetterBarProps) => {
  const { t } = useTranslation();
  const railFits = useMediaQuery("(min-width:1024px) and (min-height:680px)");

  if (!railFits) {
    return (
      <FormControl
        size="small"
        sx={{ minWidth: 120 }}
      >
        {/* Short label ("Jump") on the compact inline variant; the rail keeps the full aria below. */}
        <InputLabel id="letter-bar-label">{t("letter.jumpShort")}</InputLabel>
        <Select
          labelId="letter-bar-label"
          label={t("letter.jumpShort")}
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value || null)}
        >
          <MenuItem value="">{t("letter.all")}</MenuItem>
          {LETTERS.map((letter) => (
            <MenuItem
              key={letter}
              value={letter}
            >
              {letter}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    );
  }

  return (
    <Stack
      role="group"
      aria-label={t("letter.jump")}
      sx={{
        position: "fixed",
        right: 14,
        top: "50%",
        transform: "translateY(-50%)",
        zIndex: (theme) => theme.zIndex.fab,
        alignItems: "center",
      }}
    >
      {LETTERS.map((letter) => {
        const active = value === letter;
        return (
          <ButtonBase
            key={letter}
            aria-label={letter}
            aria-pressed={active}
            onClick={() => onChange(active ? null : letter)}
            sx={{
              width: 28,
              height: 22,
              borderRadius: 1,
              fontSize: 15,
              lineHeight: 1,
              fontWeight: active ? 700 : 500,
              color: active ? "primary.main" : "text.secondary",
              transition: "color 120ms, transform 120ms",
              "&:hover": { color: "primary.main", transform: "scale(1.4)" },
            }}
          >
            {letter}
          </ButtonBase>
        );
      })}
    </Stack>
  );
};
