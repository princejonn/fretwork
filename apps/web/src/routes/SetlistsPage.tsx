import { useBrowseSetlists } from "@fretwork/api-client";
import { BrowsePage, MediaCard, SortControl } from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useBrowseControls } from "../useBrowseControls";

export const SetlistsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Setlists default to their curated order (displayOrder, ascending).
  const { value, setValue, search, order, dir, setSort } = useBrowseControls(
    "displayOrder",
    "asc",
  );
  const setlists = useBrowseSetlists({ search, order, dir });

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
      loading={setlists.isPending}
      error={setlists.isError}
      emptyText={search ? t("browse.noMatches") : undefined}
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
