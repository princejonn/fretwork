import { useBrowseSetlists, useConfig, useSearch } from "@fretwork/api-client";
import { SORT_FIELDS } from "@fretwork/contract";
import {
  FilterSelect,
  PaginationBar,
  RangeField,
  SearchField,
  SongGrid,
  SortButtons,
  TextFilterField,
  type FilterOption,
} from "@fretwork/ui";
import { SongCardContainer } from "../containers/SongCardContainer";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
  Box,
  Button,
  Checkbox,
  Collapse,
  FormControlLabel,
  Stack,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { downloadInstruments } from "../chart-rows";
import { PAGE_SIZE_OPTIONS } from "../useBrowseControls";
import { useSearchControls, type RangeKey, type TextFacet } from "../useSearchControls";
import { useSettings } from "../use-settings";

const TEXT_FACETS: readonly TextFacet[] = ["artist", "album", "genre", "author"];
const RANGE_FACETS: ReadonlyArray<{ key: RangeKey; step?: number }> = [
  { key: "length", step: 10 },
  { key: "year" },
  { key: "nps" },
  { key: "maxNps" },
];

// The advanced search: a free-text query + facets (sort, instruments, difficulty, features, issues)
// over the whole catalog, into song detail. State is URL-backed (shareable); the vocab comes from
// /config. Text/numeric/setlist facets can layer on later — these cover the core find-charts flow.
export const SearchPage = () => {
  const { t } = useTranslation();
  // Dynamic i18n keys (per issue code / config key) — the typed t() only accepts literal keys.
  // Second arg is the fallback (the proxy's English label) used when a key isn't translated yet.
  const tk = t as unknown as (key: string, fallback?: string) => string;
  const navigate = useNavigate();
  const config = useConfig();
  const c = config.data;
  const { settings } = useSettings();

  // instrument key → config entry (label + icon), for the "what you'd get" row on each song card.
  const instrumentMap = useMemo(
    () => new Map((c?.instruments ?? []).map((i) => [i.key, i])),
    [c],
  );

  const s = useSearchControls();
  const results = useSearch(s.request, s.active);
  const setlists = useBrowseSetlists({ pageSize: 200 });
  const setlistOptions: FilterOption[] = (setlists.data?.data ?? []).map((sl) => ({
    value: sl.id,
    label: sl.name,
  }));

  // Open the advanced panel on load if any of its facets are already active (shared URL).
  const moreActive =
    TEXT_FACETS.some((f) => s.text[f]) ||
    RANGE_FACETS.some(
      ({ key }) => s.ranges[key].min != null || s.ranges[key].max != null,
    ) ||
    s.setlistIds.length > 0 ||
    s.drumTypes.length > 0 ||
    Boolean(s.source);
  const [more, setMore] = useState(moreActive);

  // Translate each config key under its namespace (instrument/difficulty/flag), falling back to the
  // proxy's English label if a translation is missing.
  const vocab = (
    ns: string,
    rows?: Array<{ key: string; label: string }>,
  ): FilterOption[] =>
    (rows ?? []).map((r) => ({ value: r.key, label: tk(`${ns}.${r.key}`, r.label) }));

  // No "relevance" pseudo-field: an empty sort IS relevance (resolved server-side).
  const sortOptions = SORT_FIELDS.map((f) => ({ value: f, label: tk(`sort.${f}`) }));
  const issueOptions: FilterOption[] = (c?.issueCodes ?? []).map((i) => ({
    value: i.code,
    label: tk(`issue.${i.code}`),
  }));

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Typography
        variant="h4"
        sx={{ mb: 3, fontWeight: 700 }}
      >
        {t("nav.search")}
      </Typography>

      <Box sx={{ mb: 2 }}>
        <SearchField
          value={s.value}
          onChange={s.setValue}
          placeholder={t("search.placeholder")}
        />
      </Box>

      <Stack
        direction="row"
        spacing={1}
        sx={{ mb: 4, flexWrap: "wrap", gap: 1, alignItems: "center" }}
      >
        <SortButtons
          options={sortOptions}
          value={s.sort}
          onCycle={s.cycleSort}
        />
        <FilterSelect
          label={t("filter.instruments")}
          options={vocab("instrument", c?.instruments)}
          value={s.instruments}
          onChange={(v) => s.setList("instruments", v)}
        />
        <FilterSelect
          label={t("filter.difficulties")}
          options={vocab("difficulty", c?.difficulties)}
          value={s.difficulties}
          onChange={(v) => s.setList("difficulties", v)}
        />
        <FilterSelect
          label={t("filter.flags")}
          options={vocab("flag", c?.flags)}
          value={s.flags}
          onChange={(v) => s.setList("flags", v)}
        />
        <FilterSelect
          label={t("filter.issues")}
          options={issueOptions}
          value={s.issues}
          onChange={(v) => s.setList("issues", v)}
          minWidth={180}
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={s.cleanOnly}
              onChange={(e) => s.setCleanOnly(e.target.checked)}
            />
          }
          label={t("filter.cleanOnly")}
        />
        {s.active && (
          <Button
            size="small"
            onClick={s.clear}
          >
            {t("filter.clear")}
          </Button>
        )}
      </Stack>

      <Box sx={{ mb: 4 }}>
        <Button
          size="small"
          onClick={() => setMore((open) => !open)}
          startIcon={
            <ExpandMoreIcon
              sx={{ transform: more ? "rotate(180deg)" : "none", transition: "0.2s" }}
            />
          }
        >
          {t("filter.more")}
        </Button>
        <Collapse in={more}>
          <Stack
            direction="row"
            sx={{ mt: 2, flexWrap: "wrap", gap: 2, alignItems: "flex-start" }}
          >
            {TEXT_FACETS.map((facet) => (
              <TextFilterField
                key={facet}
                label={tk(`filter.${facet}`)}
                value={s.text[facet]}
                onCommit={(value) => s.setText(facet, value)}
                minWidth={150}
              />
            ))}
            <TextFilterField
              label={t("filter.source")}
              value={s.source}
              onCommit={s.setSource}
              minWidth={150}
            />
            {RANGE_FACETS.map(({ key, step }) => (
              <RangeField
                key={key}
                label={tk(`filter.${key}`)}
                min={s.ranges[key].min}
                max={s.ranges[key].max}
                onChange={(min, max) => s.setRange(key, min, max)}
                step={step}
              />
            ))}
            <FilterSelect
              label={t("filter.drumType")}
              options={vocab("drumType", c?.drumTypes)}
              value={s.drumTypes}
              onChange={s.setDrumTypes}
              minWidth={150}
            />
            <FilterSelect
              label={t("filter.setlist")}
              options={setlistOptions}
              value={s.setlistIds}
              onChange={s.setSetlists}
              minWidth={180}
            />
          </Stack>
        </Collapse>
      </Box>

      {!s.active ? (
        <Typography color="text.secondary">{t("search.prompt")}</Typography>
      ) : (
        <>
          {results.isError ? (
            <Typography color="error">{t("browse.error")}</Typography>
          ) : results.data && results.data.data.length === 0 ? (
            <Typography color="text.secondary">{t("browse.noMatches")}</Typography>
          ) : (
            <SongGrid>
              {results.data?.data.map((song) => (
                <SongCardContainer
                  key={song.id}
                  id={song.id}
                  title={song.name}
                  subtitle={[song.artist, song.album].filter(Boolean).join(" · ")}
                  imageUrl={song.artUrl}
                  instruments={downloadInstruments(song.charts, settings, instrumentMap)}
                  hasPreview={song.hasPreview}
                  onOpen={() => navigate(`/songs/${song.id}`)}
                />
              ))}
            </SongGrid>
          )}
          <PaginationBar
            page={s.page}
            totalPages={results.data?.totalPages ?? 1}
            onChange={s.setPage}
            pageSize={s.pageSize}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            onPageSizeChange={s.setPageSize}
          />
        </>
      )}
    </Box>
  );
};
