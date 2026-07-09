import { useBrowseArtists } from "@fretwork/api-client";
import {
  BrowseRow,
  LetterBar,
  MediaCard,
  PaginationBar,
  SearchLayout,
  SortButtons,
} from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { PAGE_SIZE_OPTIONS, useBrowseControls } from "../hooks/useBrowseControls";
import { useRequiredParams } from "../hooks/use-required-params";

export const ArtistsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    value,
    setValue,
    search,
    prefix,
    setPrefix,
    sort,
    sortParam,
    cycleSort,
    selectRelevance,
    setSort,
    page,
    setPage,
    pageSize,
    setPageSize,
  } = useBrowseControls("artists");
  const required = useRequiredParams();
  const artists = useBrowseArtists({
    search,
    prefix: prefix ?? undefined,
    sort: sortParam,
    page,
    pageSize,
    ...required,
  });

  const sortOptions = [
    { value: "popularity", label: t("sort.popularity") },
    { value: "songCount", label: t("sort.songCount") },
    { value: "albumCount", label: t("sort.albumCount") },
    { value: "name", label: t("sort.name") },
  ];

  return (
    <SearchLayout
      title={t("nav.artists")}
      search={value}
      onSearchChange={setValue}
      searchPlaceholder={t("browse.filterArtists")}
      sort={
        <SortButtons
          options={sortOptions}
          value={sort}
          onCycle={cycleSort}
          relevanceLabel={t("sort.relevance")}
          onRelevance={selectRelevance}
          clearLabel={t("sort.clear")}
          onSelectSort={setSort}
          sortLabel={t("sort.by")}
        />
      }
      letterBar={
        <LetterBar
          value={prefix}
          onChange={setPrefix}
        />
      }
      footer={
        <PaginationBar
          page={page}
          totalPages={artists.data?.totalPages ?? 1}
          onChange={setPage}
          pageSize={pageSize}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onPageSizeChange={setPageSize}
        />
      }
    >
      <BrowseRow
        loading={artists.isPending}
        error={artists.isError}
        emptyText={search || prefix ? t("browse.noMatches") : undefined}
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
      </BrowseRow>
    </SearchLayout>
  );
};
