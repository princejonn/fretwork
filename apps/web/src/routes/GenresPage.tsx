import { useBrowseGenres } from "@fretwork/api-client";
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

export const GenresPage = () => {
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
  const genres = useBrowseGenres({
    search,
    sort: sortParam,
    page,
    pageSize,
    ...required,
  });

  const sortOptions = [
    { value: "popularity", label: t("sort.popularity") },
    { value: "songCount", label: t("sort.songCount") },
    { value: "chartCount", label: t("sort.chartCount") },
    { value: "name", label: t("sort.name") },
  ];

  return (
    <BrowsePage
      title={t("nav.genres")}
      search={value}
      onSearchChange={setValue}
      searchPlaceholder={t("browse.filterGenres")}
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
      loading={genres.isPending}
      error={genres.isError}
      emptyText={search ? t("browse.noMatches") : undefined}
      footer={
        <PaginationBar
          page={page}
          totalPages={genres.data?.totalPages ?? 1}
          onChange={setPage}
          pageSize={pageSize}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onPageSizeChange={setPageSize}
        />
      }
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
    </BrowsePage>
  );
};
