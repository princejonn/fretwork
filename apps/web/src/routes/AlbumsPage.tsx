import { useBrowseAlbums } from "@fretwork/api-client";
import { BrowsePage, MediaCard } from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { useSearchFilter } from "../useSearchFilter";

export const AlbumsPage = () => {
  const { t } = useTranslation();
  const { value, setValue, search } = useSearchFilter();
  const albums = useBrowseAlbums({ search });

  return (
    <BrowsePage
      title={t("nav.albums")}
      search={value}
      onSearchChange={setValue}
      searchPlaceholder={t("browse.filterAlbums")}
      loading={albums.isPending}
      error={albums.isError}
      emptyText={search ? t("browse.noMatches") : undefined}
    >
      {albums.data?.data.map((album) => (
        <MediaCard
          key={album.id}
          title={album.name}
          subtitle={t("browse.songCount", { count: album.songCount })}
          imageUrl={album.artUrl}
        />
      ))}
    </BrowsePage>
  );
};
