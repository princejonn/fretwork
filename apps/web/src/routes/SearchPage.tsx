import {
  useBrowseSetlists,
  useConfig,
  useSearchAlbums,
  useSearchArtists,
  useSearchGenres,
  useSearchSetlists,
  useSearchSongs,
} from "@fretwork/api-client";
import {
  ISSUE_SEVERITIES,
  SORT_FIELDS,
  SUGGEST_KINDS,
  type SearchSong,
} from "@fretwork/contract";
import {
  BrowseRow,
  CollageCard,
  CoverCard,
  FilterSelect,
  MediaCard,
  PaginationBar,
  RangeField,
  SearchLayout,
  SONG_CARD_COLUMNS,
  SongGrid,
  SortButtons,
  type FilterOption,
} from "@fretwork/ui";
import { SongCardContainer } from "../containers/SongCardContainer";
import { SuggestFieldContainer } from "../containers/SuggestFieldContainer";
import { Box, Button, Stack, Typography } from "@mui/material";
import type { FC, PropsWithChildren, ReactNode } from "react";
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

/** A labelled group of filter controls that wrap onto multiple rows as space allows. */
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

/** One result section (a titled grid). Hidden once it has loaded with no matches, so a bare-query
 *  search only shows the entities that actually match (Apple-style). */
const ResultSection: FC<
  PropsWithChildren<{
    title: string;
    result: { isPending: boolean; isError: boolean; data?: { data: unknown[] } };
    columns?: Partial<Record<"xs" | "sm" | "md" | "lg" | "xl", number>>;
    minColWidth?: number;
  }>
> = ({ title, result, columns, minColWidth, children }) => {
  const empty =
    !result.isPending && !result.isError && (result.data?.data.length ?? 0) === 0;
  if (empty) return null;
  return (
    <BrowseRow
      title={title}
      columns={columns}
      minColWidth={minColWidth}
      loading={result.isPending}
      error={result.isError}
    >
      {children}
    </BrowseRow>
  );
};

// Advanced search over the whole catalog. A bare query fans out to per-entity sections (songs +
// artists + albums + genres + setlists, each ≤20, rendered as it resolves); the moment any advanced
// knob is turned it collapses to a filtered songs-only grid (with sort + paging). Search is pure —
// settings never filter it. State is URL-backed; vocab comes from /config.
export const SearchPage = () => {
  const { t } = useTranslation();
  const tk = t as unknown as (key: string, fallback?: string) => string;
  const navigate = useNavigate();
  const config = useConfig();
  const c = config.data;

  const s = useSearchControls(useSearchPreseed());
  const query = s.search;
  // Multi-entity (songs + artists + albums + genres + setlists) while there's a bare relevance query;
  // turning any advanced filter OR picking an explicit sort collapses it to the songs-only grid — a
  // chosen sort means "show me the songs, ordered this way", not the per-entity relevance preview.
  const multi = Boolean(query) && !s.hasFilters && s.sort.length === 0;

  // Songs: a query-only top-20 preview in multi mode, else the full filtered/sorted/paged search.
  const songs = useSearchSongs(
    multi ? { ...s.request, page: 1, pageSize: 20 } : s.request,
    s.active,
  );
  const artists = useSearchArtists(query, multi);
  const albums = useSearchAlbums(query, multi);
  const genres = useSearchGenres(query, multi);
  const setlists = useSearchSetlists(query, multi);
  // Split like the setlists page: official (a franchise `series` — guitarHero/rockBand/other, box-art
  // covers) vs community (the "community" series or none, collage tiles). Relevance order preserved.
  const setlistItems = setlists.data?.data ?? [];
  const officialSetlists = setlistItems.filter(
    (sl) => sl.series != null && sl.series !== "community",
  );
  const communitySetlists = setlistItems.filter(
    (sl) => sl.series == null || sl.series === "community",
  );

  const setlistBrowse = useBrowseSetlists({ pageSize: 200 });
  const setlistOptions: FilterOption[] = (setlistBrowse.data?.data ?? []).map((sl) => ({
    value: sl.id,
    label: sl.name,
  }));

  const vocab = (
    ns: string,
    rows?: Array<{ key: string; label: string }>,
  ): FilterOption[] =>
    (rows ?? []).map((r) => ({ value: r.key, label: tk(`${ns}.${r.key}`, r.label) }));

  const sortOptions = SORT_FIELDS.map((f) => ({ value: f, label: tk(`sort.${f}`) }));
  const severityOptions: FilterOption[] = ISSUE_SEVERITIES.map((sev) => ({
    value: sev,
    label: tk(`severity.${sev}`),
  }));

  // The advanced knobs (grouped, always shown) — the extra "inputs" over a plain list page.
  const filters = (
    <Box sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: "background.paper", borderRadius: 2 }}>
      <Stack spacing={3}>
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
    </Box>
  );

  const songCard = (song: SearchSong): ReactNode => (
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
  );

  return (
    <SearchLayout
      filters={filters}
      // Always shown: relevance (the default) gives the multi-entity view; picking a field sort
      // switches to the songs-only grid ordered that way.
      sort={
        <SortButtons
          options={sortOptions}
          value={s.sort}
          onCycle={s.cycleSort}
          relevanceLabel={t("sort.relevance")}
          onRelevance={s.selectRelevance}
          clearLabel={t("sort.clear")}
          onSelectSort={s.setSort}
          sortLabel={t("sort.by")}
        />
      }
      sortAction={
        s.active ? (
          <Button
            size="small"
            onClick={s.clear}
          >
            {t("filter.clear")}
          </Button>
        ) : undefined
      }
      footer={
        !multi && s.active ? (
          <PaginationBar
            page={s.page}
            totalPages={songs.data?.totalPages ?? 1}
            onChange={s.setPage}
            pageSize={s.pageSize}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            onPageSizeChange={s.setPageSize}
          />
        ) : undefined
      }
    >
      {!s.active ? (
        <Typography color="text.secondary">{t("search.prompt")}</Typography>
      ) : multi ? (
        <Stack spacing={1}>
          <ResultSection
            title={t("search.songs")}
            result={songs}
            columns={SONG_CARD_COLUMNS}
          >
            {songs.data?.data.map(songCard)}
          </ResultSection>

          <ResultSection
            title={t("nav.artists")}
            result={artists}
          >
            {artists.data?.data.map((artist) => (
              <MediaCard
                key={artist.id}
                title={artist.name}
                subtitle={t("browse.songCount", { count: artist.songCount })}
                imageUrl={artist.imageUrl ?? artist.artUrl}
                onClick={() => navigate(`/artists/${artist.id}`)}
              />
            ))}
          </ResultSection>

          <ResultSection
            title={t("nav.albums")}
            result={albums}
          >
            {albums.data?.data.map((album) => (
              <MediaCard
                key={album.id}
                title={album.name}
                subtitle={album.artist}
                imageUrl={album.artUrl}
                onClick={() => navigate(`/albums/${album.id}`)}
              />
            ))}
          </ResultSection>

          <ResultSection
            title={t("nav.genres")}
            result={genres}
          >
            {genres.data?.data.map((genre) => (
              <MediaCard
                key={genre.id}
                title={genre.name}
                subtitle={t("browse.songCount", { count: genre.songCount })}
                imageUrl={genre.artUrl}
                onClick={() => navigate(`/genres/${genre.id}`)}
              />
            ))}
          </ResultSection>

          {/* Setlists — official box-art covers first, community collages underneath (mirrors the
              setlists page). Each row hides when its group has no matches. */}
          {setlists.isPending || officialSetlists.length > 0 ? (
            <BrowseRow
              title={t("nav.setlists")}
              loading={setlists.isPending}
              error={setlists.isError}
            >
              {officialSetlists.map((setlist) => (
                <CoverCard
                  key={setlist.id}
                  title={setlist.name}
                  subtitle={t("browse.songCount", { count: setlist.songCount })}
                  imageUrl={setlist.artUrl}
                  onClick={() => navigate(`/setlists/${setlist.id}`)}
                />
              ))}
            </BrowseRow>
          ) : null}
          {communitySetlists.length > 0 ? (
            <BrowseRow
              // Under the same "Setlists" header — titled only if there's no official row above it.
              title={officialSetlists.length > 0 ? undefined : t("nav.setlists")}
              minColWidth={300}
            >
              {communitySetlists.map((setlist) => (
                <CollageCard
                  key={setlist.id}
                  title={setlist.name}
                  subtitle={t("browse.songCount", { count: setlist.songCount })}
                  tiles={setlist.coverTiles}
                  onClick={() => navigate(`/setlists/${setlist.id}`)}
                />
              ))}
            </BrowseRow>
          ) : null}
        </Stack>
      ) : songs.isError ? (
        <Typography color="error">{t("browse.error")}</Typography>
      ) : songs.data && songs.data.data.length === 0 ? (
        <Typography color="text.secondary">{t("browse.noMatches")}</Typography>
      ) : (
        <SongGrid>{songs.data?.data.map(songCard)}</SongGrid>
      )}
    </SearchLayout>
  );
};
