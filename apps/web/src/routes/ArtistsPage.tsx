import { useBrowseArtists } from "@fretwork/api-client";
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

export const ArtistsPage = () => {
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
  const artists = useBrowseArtists({
    search,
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
    <BrowsePage
      title={t("nav.artists")}
      search={value}
      onSearchChange={setValue}
      searchPlaceholder={t("browse.filterArtists")}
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
      loading={artists.isPending}
      error={artists.isError}
      emptyText={search ? t("browse.noMatches") : undefined}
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
      {artists.data?.data.map((artist) => (
        <MediaCard
          key={artist.id}
          title={artist.name}
          subtitle={t("browse.songCount", { count: artist.songCount })}
          imageUrl={artist.imageUrl ?? artist.artUrl}
          onClick={() => navigate(`/artists/${artist.id}`)}
        />
      ))}
    </BrowsePage>
  );
};
