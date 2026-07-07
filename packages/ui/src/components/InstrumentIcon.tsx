import { Box } from "@mui/material";

export interface InstrumentIconProps {
  /** The icon URL from `/v1/config` (`instrument.iconUrl`); null → the label as a text fallback.
   *  The client never builds this URL — it comes verbatim from the proxy config. */
  iconUrl?: string | null;
  /** Human label (config `instrument.label`) — used as alt text + tooltip. */
  label: string;
  /** Square icon size in px (default 20). */
  size?: number;
}

/** A single instrument glyph (guitar / bass / drums / …), sourced from `/v1/config`. Inline, so a
 *  chart's instruments render as an icon row. Falls back to the label text when config has no icon. */
export const InstrumentIcon = ({ iconUrl, label, size = 20 }: InstrumentIconProps) =>
  iconUrl ? (
    <Box
      component="img"
      src={iconUrl}
      alt={label}
      title={label}
      sx={{
        width: size,
        height: size,
        objectFit: "contain",
        display: "inline-block",
        verticalAlign: "middle",
      }}
    />
  ) : (
    <Box
      component="span"
      title={label}
      sx={{ fontSize: 12, color: "text.secondary" }}
    >
      {label}
    </Box>
  );
