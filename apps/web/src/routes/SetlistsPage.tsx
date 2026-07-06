import { useBrowseSetlists } from "@fretwork/api-client";
import {
  BrowsePage,
  LetterBar,
  MediaCard,
  PaginationBar,
  SortControl,
} from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { activeLetter } from "../letter";
import { PAGE_SIZE_OPTIONS, useBrowseControls } from "../useBrowseControls";

export const SetlistsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Setlists default to their curated order (displayOrder, ascending).
  const {
    value,
    setValue,
    search,
    setQuery,
    order,
    dir,
    setSort,
    page,
    setPage,
    pageSize,
    setPageSize,
  } = useBrowseControls("displayOrder", "asc");
  const setlists = useBrowseSetlists({ search, order, dir, page, pageSize });

  const sortOptions = [
    { value: "displayOrder", label: t("sort.displayOrder") },
    { value: "popularity", label: t("sort.popularity") },
    { value: "songCount", label: t("sort.songCount") },
    { value: "name", label: t("sort.name") },
  ];

  return (
    <BrowsePage
      title={t("nav.setlists")}
      search={value}
      onSearchChange={setValue}
      searchPlaceholder={t("browse.filterSetlists")}
      sort={
        <SortControl
          options={sortOptions}
          value={order}
          dir={dir}
          onChange={setSort}
        />
      }
      letterBar={
        <LetterBar
          value={activeLetter(search)}
          onChange={(letter) => setQuery(letter ? letter.toLowerCase() : "")}
        />
      }
      loading={setlists.isPending}
      error={setlists.isError}
      emptyText={search ? t("browse.noMatches") : undefined}
      footer={
        <PaginationBar
          page={page}
          totalPages={setlists.data?.totalPages ?? 1}
          onChange={setPage}
          pageSize={pageSize}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onPageSizeChange={setPageSize}
        />
      }
    >
      {setlists.data?.data.map((setlist) => (
        <MediaCard
          key={setlist.id}
          title={setlist.name}
          subtitle={t("browse.songCount", { count: setlist.songCount })}
          imageUrl={null}
          onClick={() => navigate(`/setlists/${setlist.id}`)}
        />
      ))}
    </BrowsePage>
  );
};
