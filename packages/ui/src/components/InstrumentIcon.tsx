import { Box } from "@mui/material";

/** How strongly to emphasise an instrument/author against the user's settings:
 *  - `match` → green: a required instrument / the top-priority author (the "this is it" signal);
 *  - `preferred` → purple: on the user's list but not required / a lower-priority author. */
export type HighlightKind = "match" | "preferred";

/** MUI palette colour per highlight kind. */
export const HIGHLIGHT_COLOR: Record<HighlightKind, "success.main" | "primary.main"> = {
  match: "success.main",
  preferred: "primary.main",
};

export interface InstrumentIconProps {
  /** The icon URL from `/v1/config` (`instrument.iconUrl`); null → the label as a text fallback.
   *  The client never builds this URL — it comes verbatim from the proxy config. */
  iconUrl?: string | null;
  /** Human label (config `instrument.label`) — used as alt text + tooltip. */
  label: string;
  /** Square icon size in px (default 20). */
  size?: number;
  /** Ring the icon: green when the user *requires* it, purple when it's merely on their list. */
  highlight?: HighlightKind;
}

/** A single instrument glyph (guitar / bass / drums / …), sourced from `/v1/config`. Inline, so a
 *  chart's instruments render as an icon row. Falls back to the label text when config has no icon.
 *  `highlight` rings it green (required) or purple (on the user's list) — see {@link HighlightKind}. */
export const InstrumentIcon = ({
  iconUrl,
  label,
  size = 20,
  highlight,
}: InstrumentIconProps) => {
  const color = highlight ? HIGHLIGHT_COLOR[highlight] : undefined;
  const glyph = iconUrl ? (
    <Box
      component="img"
      src={iconUrl}
      alt={label}
      title={label}
      sx={{ width: size, height: size, objectFit: "contain", display: "block" }}
    />
  ) : (
    <Box
      component="span"
      title={label}
      sx={{ fontSize: 12, color: color ?? "text.secondary" }}
    >
      {label}
    </Box>
  );

  return (
    <Box
      component="span"
      data-highlighted={highlight || undefined}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        p: 0.25,
        borderRadius: 1,
        boxShadow: color
          ? (theme) =>
              `0 0 0 2px ${theme.palette[highlight === "match" ? "success" : "primary"].main}`
          : "none",
      }}
    >
      {glyph}
    </Box>
  );
};
