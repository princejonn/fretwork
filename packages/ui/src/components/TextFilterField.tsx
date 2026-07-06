import { TextField } from "@mui/material";
import { useEffect, useState } from "react";

export interface TextFilterFieldProps {
  label: string;
  /** The committed value (from the URL). */
  value: string;
  /** Called on blur or Enter with the trimmed value (commits to the URL — not per keystroke, so it
   *  doesn't refetch on every character). */
  onCommit: (value: string) => void;
  placeholder?: string;
  minWidth?: number;
}

/** A single free-text search facet (e.g. "Album contains…"). Holds the input locally and commits on
 *  blur / Enter, so typing doesn't spam the request. Presentational — the page maps it to a text
 *  filter and keeps the value in the URL. */
export const TextFilterField = ({
  label,
  value,
  onCommit,
  placeholder,
  minWidth = 160,
}: TextFilterFieldProps) => {
  const [draft, setDraft] = useState(value);

  // Resync when the committed value changes elsewhere (e.g. Clear all).
  useEffect(() => setDraft(value), [value]);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed !== value) onCommit(trimmed);
  };

  return (
    <TextField
      size="small"
      label={label}
      placeholder={placeholder}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit();
      }}
      sx={{ minWidth }}
    />
  );
};
