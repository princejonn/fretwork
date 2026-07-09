import { useBrowseAlbums } from "@fretwork/api-client";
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

export const AlbumsPage = () => {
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
  } = useBrowseControls("albums");
  const required = useRequiredParams();
  const albums = useBrowseAlbums({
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
    { value: "year", label: t("sort.year") },
    { value: "name", label: t("sort.name") },
  ];

  return (
    <SearchLayout
      title={t("nav.albums")}
      search={value}
      onSearchChange={setValue}
      searchPlaceholder={t("browse.filterAlbums")}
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
          totalPages={albums.data?.totalPages ?? 1}
          onChange={setPage}
          pageSize={pageSize}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onPageSizeChange={setPageSize}
        />
      }
    >
      <BrowseRow
        loading={albums.isPending}
        error={albums.isError}
        emptyText={search || prefix ? t("browse.noMatches") : undefined}
      >
        {albums.data?.data.map((album) => (
          <MediaCard
            key={album.id}
            title={album.name}
            subtitle={t("browse.songCount", { count: album.songCount })}
            imageUrl={album.artUrl}
            onClick={() => navigate(`/albums/${album.id}`)}
          />
        ))}
      </BrowseRow>
    </SearchLayout>
  );
};
