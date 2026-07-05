import { useBrowseArtists } from "@fretwork/api-client";
import { BrowsePage, MediaCard, SortControl } from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useBrowseControls } from "../useBrowseControls";

export const ArtistsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { value, setValue, search, order, dir, setSort } = useBrowseControls("songCount");
  const artists = useBrowseArtists({ search, order, dir });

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
        <SortControl
          options={sortOptions}
          value={order}
          dir={dir}
          onChange={setSort}
        />
      }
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
          onClick={() => navigate(`/artists/${artist.id}`)}
        />
      ))}
    </BrowsePage>
  );
};
