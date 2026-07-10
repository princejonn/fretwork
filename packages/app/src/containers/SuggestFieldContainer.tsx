import { useResolveSuggest, useSuggest } from "@fretwork/api-client";
import type { SuggestKind } from "@fretwork/contract";
import { SuggestField, type SuggestOption } from "@fretwork/ui";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebounced } from "../hooks/use-debounced";

export interface SuggestFieldContainerProps {
  kind: SuggestKind;
  label: string;
  placeholder?: string;
  /** Picked entity ids (the URL carries ids only; chip names are resolved here). */
  value: string[];
  onChange: (ids: string[]) => void;
  minWidth?: number;
}

/**
 * Wires a {@link SuggestField} to `/v1/suggest/:kind`: owns the input + its debounce, fetches typeahead
 * suggestions (≥2 chars), and — since the page stores picks as bare ids — resolves the picked ids back
 * to names (`useResolveSuggest`) so the chips read as names, not ids. The same container backs every
 * search facet (artist/album/genre/author/source).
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
  // Names for the picked ids (the URL carries ids only). Covers deep-linked / "See all songs" links.
  const resolved = useResolveSuggest(kind, value);

  // Accumulate id → option from BOTH the live suggestions (fresh selections) and the resolve fetch
  // (deep-linked ids), so a chip never regresses to its raw id once a name is known.
  const nameCache = useRef(new Map<string, SuggestOption>());
  for (const o of [...(query.data ?? []), ...(resolved.data ?? [])])
    nameCache.current.set(o.id, o);
  const chips: SuggestOption[] = value.map(
    (id) => nameCache.current.get(id) ?? { id, name: id, songs: 0 },
  );

  const tooShort = debounced.trim().length < 2;
  return (
    <SuggestField
      label={label}
      placeholder={placeholder}
      value={chips}
      onChange={(items) => onChange(items.map((o) => o.id))}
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
