import { useConfig, useSearch } from "@fretwork/api-client";
import { SORT_FIELDS } from "@fretwork/contract";
import {
  BrowseRow,
  FilterSelect,
  MediaCard,
  PaginationBar,
  SearchField,
  SortControl,
  type FilterOption,
} from "@fretwork/ui";
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Stack,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { PAGE_SIZE_OPTIONS } from "../useBrowseControls";
import { useSearchControls } from "../useSearchControls";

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

  const s = useSearchControls();
  const results = useSearch(s.request, s.active);

  // Translate each config key under its namespace (instrument/difficulty/flag), falling back to the
  // proxy's English label if a translation is missing.
  const vocab = (
    ns: string,
    rows?: Array<{ key: string; label: string }>,
  ): FilterOption[] =>
    (rows ?? []).map((r) => ({ value: r.key, label: tk(`${ns}.${r.key}`, r.label) }));

  const sortOptions: FilterOption[] = [
    { value: "relevance", label: t("sort.relevance") },
    ...SORT_FIELDS.map((f) => ({ value: f, label: tk(`sort.${f}`) })),
  ];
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
        <SortControl
          options={sortOptions}
          value={s.sort}
          dir={s.dir}
          onChange={s.setSort}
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

      {!s.active ? (
        <Typography color="text.secondary">{t("search.prompt")}</Typography>
      ) : (
        <>
          <BrowseRow
            loading={results.isPending}
            error={results.isError}
            emptyText={t("browse.noMatches")}
          >
            {results.data?.data.map((song) => (
              <MediaCard
                key={song.songKey}
                title={song.name}
                subtitle={[song.artist, song.year].filter(Boolean).join(" · ")}
                imageUrl={song.artUrl}
                onClick={() => navigate(`/songs/${encodeURIComponent(song.songKey)}`)}
              />
            ))}
          </BrowseRow>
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
