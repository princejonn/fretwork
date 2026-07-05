import { useBrowseArtists } from "@fretwork/api-client";
import { BrowsePage, MediaCard } from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { useSearchFilter } from "../useSearchFilter";

export const ArtistsPage = () => {
  const { t } = useTranslation();
  const { value, setValue, search } = useSearchFilter();
  const artists = useBrowseArtists({ search });

  return (
    <BrowsePage
      title={t("nav.artists")}
      search={value}
      onSearchChange={setValue}
      searchPlaceholder={t("browse.filterArtists")}
      loading={artists.isPending}
      error={artists.isError}
      emptyText={search ? t("browse.noMatches") : undefined}
    >
      {artists.data?.data.map((artist) => (
        <MediaCard
          key={artist.id}
          title={artist.name}
          subtitle={t("browse.songCount", { count: artist.songCount })}
          imageUrl={artist.imageUrl ?? artist.artUrl}
        />
      ))}
    </BrowsePage>
  );
};
