import { useSuggest } from "@fretwork/api-client";
import type { SuggestKind } from "@fretwork/contract";
import { SuggestField, type SuggestOption } from "@fretwork/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebounced } from "../hooks/use-debounced";

export interface SuggestFieldContainerProps {
  kind: SuggestKind;
  label: string;
  placeholder?: string;
  value: SuggestOption[];
  onChange: (value: SuggestOption[]) => void;
  minWidth?: number;
}

/**
 * Wires a {@link SuggestField} to the `/v1/suggest/:kind` typeahead: owns the input + its debounce,
 * fetches suggestions (≥2 chars), and merges the current selection into the options so chips resolve.
 * The same container backs every search facet (artist/album/genre/author/source) — and later the
 * settings author picker.
 */
export const SuggestFieldContainer = ({
  kind,
  label,
  placeholder,
  value,
  onChange,
  minWidth,
}: SuggestFieldContainerProps) => {
  const { t } = useTranslation();
  const [input, setInput] = useState("");
  const debounced = useDebounced(input, 250);
  const query = useSuggest(kind, debounced);

  // Options are ONLY the fresh suggestions for the current query — never the current selection (for a
  // multi-select the chips render from `value` on their own, so an already-picked item shouldn't
  // linger in the list when you search for something new).
  const tooShort = debounced.trim().length < 2;
  return (
    <SuggestField
      label={label}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      options={query.data ?? []}
      inputValue={input}
      onInputChange={setInput}
      loading={query.isFetching && !tooShort}
      songsLabel={(n) => t("browse.songCount", { count: n })}
      noOptionsText={tooShort ? t("search.typeToSearch") : t("browse.noMatches")}
      minWidth={minWidth}
    />
  );
};
