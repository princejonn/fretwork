import { useBrowseGenres } from "@fretwork/api-client";
import { BrowsePage, MediaCard } from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { useSearchFilter } from "../useSearchFilter";

export const GenresPage = () => {
  const { t } = useTranslation();
  const { value, setValue, search } = useSearchFilter();
  const genres = useBrowseGenres({ search });

  return (
    <BrowsePage
      title={t("nav.genres")}
      search={value}
      onSearchChange={setValue}
      searchPlaceholder={t("browse.filterGenres")}
      loading={genres.isPending}
      error={genres.isError}
      emptyText={search ? t("browse.noMatches") : undefined}
    >
      {genres.data?.data.map((genre) => (
        <MediaCard
          key={genre.id}
          title={genre.name}
          subtitle={t("browse.songCount", { count: genre.songCount })}
          imageUrl={genre.artUrl}
        />
      ))}
    </BrowsePage>
  );
};
