import { Box, Tooltip } from "@mui/material";

// Canonical tier order → the badge reads easy→expert regardless of input order. First letter of each
// key is its glyph (Easy→E, Medium→M, Hard→H, Expert→X uses the last letter by convention).
const ORDER: { key: string; glyph: string }[] = [
  { key: "easy", glyph: "E" },
  { key: "medium", glyph: "M" },
  { key: "hard", glyph: "H" },
  { key: "expert", glyph: "X" },
];

export interface DifficultyBadgeProps {
  /** Charted difficulty tiers present (config keys: easy/medium/hard/expert). Rendered as glyphs in
   *  canonical order — "EMHX" (all four), "HX" (hard+expert), "X" (expert-only). */
  difficulties: string[];
  /** Accessible name + hover tooltip (e.g. "Difficulties: Hard, Expert"). */
  label?: string;
}

/** A compact difficulty-coverage badge for a chart — the tiers it charts, as letters. Presentational;
 *  the caller passes the picked chart's tier set (aggregated across its instruments). */
export const DifficultyBadge = ({ difficulties, label }: DifficultyBadgeProps) => {
  const glyphs = ORDER.filter((d) => difficulties.includes(d.key))
    .map((d) => d.glyph)
    .join("");
  if (!glyphs) return null;
  return (
    <Tooltip title={label ?? ""}>
      <Box
        component="span"
        sx={{
          fontFamily: "monospace",
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.08em",
          lineHeight: 1.4,
          px: 0.5,
          borderRadius: 0.5,
          color: "text.secondary",
          bgcolor: "action.hover",
          flexShrink: 0,
        }}
      >
        {glyphs}
      </Box>
    </Tooltip>
  );
};
