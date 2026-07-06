import { useBrowseAlbums } from "@fretwork/api-client";
import { BrowsePage, MediaCard, PaginationBar, SortControl } from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { PAGE_SIZE_OPTIONS, useBrowseControls } from "../useBrowseControls";

export const AlbumsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    value,
    setValue,
    search,
    order,
    dir,
    setSort,
    page,
    setPage,
    pageSize,
    setPageSize,
  } = useBrowseControls("songCount");
  const albums = useBrowseAlbums({ search, order, dir, page, pageSize });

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
        <SortControl
          options={sortOptions}
          value={order}
          dir={dir}
          onChange={setSort}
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
