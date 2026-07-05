import { useBrowseSetlists } from "@fretwork/api-client";
import { BrowsePage, MediaCard } from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { useSearchFilter } from "../useSearchFilter";

export const SetlistsPage = () => {
  const { t } = useTranslation();
  const { value, setValue, search } = useSearchFilter();
  const setlists = useBrowseSetlists({ search });

  return (
    <BrowsePage
      title={t("nav.setlists")}
      search={value}
      onSearchChange={setValue}
      searchPlaceholder={t("browse.filterSetlists")}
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
        />
      ))}
    </BrowsePage>
  );
};
