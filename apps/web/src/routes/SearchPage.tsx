import { useBrowseSetlists, useConfig, useSearch } from "@fretwork/api-client";
import { ISSUE_SEVERITIES, SORT_FIELDS, SUGGEST_KINDS } from "@fretwork/contract";
import {
  FilterSelect,
  PaginationBar,
  RangeField,
  SearchField,
  SongGrid,
  SortButtons,
  type FilterOption,
} from "@fretwork/ui";
import { SongCardContainer } from "../containers/SongCardContainer";
import { SuggestFieldContainer } from "../containers/SuggestFieldContainer";
import { Box, Button, Divider, Stack, Typography } from "@mui/material";
import type { FC, PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { PAGE_SIZE_OPTIONS } from "../hooks/useBrowseControls";
import { useSearchControls, type RangeKey } from "../hooks/useSearchControls";
import { useSearchPreseed } from "../hooks/use-search-preseed";

const RANGE_FACETS: ReadonlyArray<{ key: RangeKey; step?: number }> = [
  { key: "length", step: 10 },
  { key: "year" },
  { key: "nps" },
  { key: "maxNps" },
];

/** A labelled group of filter controls that wrap onto multiple rows as space allows. `gap` overrides
 *  the spacing between controls; `justify` the row distribution (ranges want more room + a mobile
 *  space-between so the min/max pairs don't read as one bunched heap). */
const FilterGroup: FC<
  PropsWithChildren<{
    label: string;
    gap?: number | Record<string, number>;
    justify?: string | Record<string, string>;
  }>
> = ({ label, gap = 1.5, justify = "flex-start", children }) => (
  <Box>
    <Typography
      variant="overline"
      color="text.secondary"
      sx={{ display: "block", mb: 1, lineHeight: 1.6 }}
    >
      {label}
    </Typography>
    <Stack
      direction="row"
      sx={{ flexWrap: "wrap", gap, justifyContent: justify, alignItems: "flex-start" }}
    >
      {children}
    </Stack>
  </Box>
);

// Advanced search: a free-text query + all facets (always shown, grouped) over the whole catalog,
// into song detail. State is URL-backed (shareable); the vocab comes from /config. Sort lives at the
// bottom of the search box; the results grid follows.
export const SearchPage = () => {
  const { t } = useTranslation();
  // Dynamic i18n keys (per config key) — the typed t() only accepts literal keys. Second arg is the
  // fallback (the proxy's English label) used when a key isn't translated yet.
  const tk = t as unknown as (key: string, fallback?: string) => string;
  const navigate = useNavigate();
  const config = useConfig();
  const c = config.data;

  const s = useSearchControls(300, useSearchPreseed());
  const results = useSearch(s.request, s.active);
  const setlists = useBrowseSetlists({ pageSize: 200 });
  const setlistOptions: FilterOption[] = (setlists.data?.data ?? []).map((sl) => ({
    value: sl.id,
    label: sl.name,
  }));

  // Translate each config key under its namespace (instrument/difficulty/flag), falling back to the
  // proxy's English label if a translation is missing.
  const vocab = (
    ns: string,
    rows?: Array<{ key: string; label: string }>,
  ): FilterOption[] =>
    (rows ?? []).map((r) => ({ value: r.key, label: tk(`${ns}.${r.key}`, r.label) }));

  // Song results sort by song name or artist name (the two that make sense), plus year/updated/
  // popularity. Default is name asc (shown highlighted). `name` is the SONG name here, so label it
  // "Song name" (distinct from the browse lists, where `sort.name` is the entity's own name).
  const sortOptions = SORT_FIELDS.map((f) => ({
    value: f,
    label: tk(f === "name" ? "sort.songName" : `sort.${f}`),
  }));
  // "Hide problems" — exclude charts with any problem at the chosen severity (error/warning/info).
  const severityOptions: FilterOption[] = ISSUE_SEVERITIES.map((sev) => ({
    value: sev,
    label: tk(`severity.${sev}`),
  }));

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Typography
        variant="h4"
        sx={{ mb: 3, fontWeight: 700 }}
      >
        {t("nav.search")}
      </Typography>

      {/* The search box: query + all filters (grouped, always shown) + sort at the bottom. */}
      <Box
        sx={{
          mb: 4,
          p: { xs: 1.5, sm: 2 },
          bgcolor: "background.paper",
          borderRadius: 2,
        }}
      >
        <SearchField
          value={s.value}
          onChange={s.setValue}
          placeholder={t("search.placeholder")}
          prominent
        />

        <Stack
          spacing={3}
          sx={{ mt: 4 }}
        >
          <FilterGroup label={t("search.group.details")}>
            {SUGGEST_KINDS.map((kind) => (
              <SuggestFieldContainer
                key={kind}
                kind={kind}
                label={tk(`filter.${kind}`)}
                value={s.picks[kind]}
                onChange={(items) => s.setPick(kind, items)}
                minWidth={200}
              />
            ))}
          </FilterGroup>

          <FilterGroup label={t("search.group.chart")}>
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
              label={t("filter.drumType")}
              options={vocab("drumType", c?.drumTypes)}
              value={s.drumTypes}
              onChange={s.setDrumTypes}
              minWidth={150}
            />
            <FilterSelect
              label={t("filter.flags")}
              options={vocab("flag", c?.flags)}
              value={s.flags}
              onChange={(v) => s.setList("flags", v)}
            />
            <FilterSelect
              label={t("filter.hideProblems")}
              options={severityOptions}
              value={s.excludeSeverities}
              onChange={s.setExcludeSeverities}
              minWidth={180}
            />
            <FilterSelect
              label={t("filter.setlist")}
              options={setlistOptions}
              value={s.setlistIds}
              onChange={s.setSetlists}
              minWidth={180}
            />
          </FilterGroup>

          <FilterGroup
            label={t("search.group.ranges")}
            gap={{ xs: 1.5, sm: 4 }}
            justify={{ xs: "space-between", sm: "flex-start" }}
          >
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
          </FilterGroup>
        </Stack>

        {/* Sort lives at the bottom of the search box; Clear sits opposite it. */}
        <Divider sx={{ my: 2 }} />
        <Stack
          direction="row"
          sx={{
            flexWrap: "wrap",
            gap: 1,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <SortButtons
            options={sortOptions}
            value={s.sort}
            onCycle={s.cycleSort}
            relevanceLabel={t("sort.relevance")}
            onRelevance={s.selectRelevance}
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
                  charts={song.charts}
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
