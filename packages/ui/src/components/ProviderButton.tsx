import { Button } from "@mui/material";
import { ProviderIcon } from "./ProviderIcon";
import { providerMeta } from "./providers";

export interface ProviderButtonProps {
  provider: string;
  /** The external URL (opens in a new tab). */
  url: string;
  /** Brand-name override (the page passes the `provider.<key>` translation); defaults to the
   *  built-in brand label. */
  label?: string;
}

/** A Shazam-style branded "open in <provider>" link: brand-coloured pill, brand glyph, brand name.
 *  Presentational — the page supplies the url + (translated) label. */
export const ProviderButton = ({ provider, url, label }: ProviderButtonProps) => {
  const meta = providerMeta(provider);
  return (
    <Button
      variant="contained"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      disableElevation
      startIcon={<ProviderIcon provider={provider} />}
      sx={{
        bgcolor: meta.color,
        color: meta.onColor,
        textTransform: "none",
        fontWeight: 600,
        borderRadius: 999,
        px: 2,
        "&:hover": { bgcolor: meta.color, filter: "brightness(0.9)" },
      }}
    >
      {label ?? meta.label}
    </Button>
  );
};
