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
import { activeLetter } from "@fretwork/core";
import { PAGE_SIZE_OPTIONS, useBrowseControls } from "../hooks/useBrowseControls";
import { useRequiredParams } from "../hooks/use-required-params";

export const AlbumsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    value,
    setValue,
    search,
    setQuery,
    sort,
    sortParam,
    cycleSort,
    page,
    setPage,
    pageSize,
    setPageSize,
  } = useBrowseControls([{ field: "songCount", dir: "desc" }]);
  const required = useRequiredParams();
  const albums = useBrowseAlbums({
    search,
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
        />
      }
      letterBar={
        <LetterBar
          value={activeLetter(search)}
          onChange={(letter) => setQuery(letter ? letter.toLowerCase() : "")}
        />
      }
      loading={albums.isPending}
      error={albums.isError}
      emptyText={search ? t("browse.noMatches") : undefined}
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
