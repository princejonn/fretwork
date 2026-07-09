import { useBrowseAlbums } from "@fretwork/api-client";
import {
  BrowsePage,
  LetterBar,
  MediaCard,
  PaginationBar,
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
    page,
    setPage,
    pageSize,
    setPageSize,
  } = useBrowseControls([{ field: "name", dir: "asc" }]);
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
    <BrowsePage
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
        />
      }
      letterBar={
        <LetterBar
          value={prefix}
          onChange={setPrefix}
        />
      }
      loading={albums.isPending}
      error={albums.isError}
      emptyText={search || prefix ? t("browse.noMatches") : undefined}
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
      {albums.data?.data.map((album) => (
        <MediaCard
          key={album.id}
          title={album.name}
          subtitle={t("browse.songCount", { count: album.songCount })}
          imageUrl={album.artUrl}
          onClick={() => navigate(`/albums/${album.id}`)}
        />
      ))}
    </BrowsePage>
  );
};
