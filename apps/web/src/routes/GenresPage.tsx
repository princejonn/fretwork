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
import { PAGE_SIZE_OPTIONS, useBrowseControls } from "../hooks/useBrowseControls";
import { useRequiredParams } from "../hooks/use-required-params";

export const GenresPage = () => {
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
  const genres = useBrowseGenres({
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
      loading={genres.isPending}
      error={genres.isError}
      emptyText={search || prefix ? t("browse.noMatches") : undefined}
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
