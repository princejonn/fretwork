// @fretwork/api-client — the proxy API for React apps: a conduit that bridges wire↔contract casing,
// a tuned QueryClient, a provider, and typed hooks off @fretwork/contract. No client-side data
// massaging — hooks return contract types verbatim (the proxy owns all shaping).
export { createApiClient, type ApiClient, type ApiClientOptions } from "./api-client";
export { createQueryClient } from "./query-client";
export { ApiClientProvider, useApiClient } from "./provider";
export type { BrowseListParams, RequiredParams } from "./hooks/browse-params";
export { useBrowseGenres } from "./hooks/use-browse-genres";
export { useBrowseArtists } from "./hooks/use-browse-artists";
export { useBrowseAuthors } from "./hooks/use-browse-authors";
export { useBrowseAlbums } from "./hooks/use-browse-albums";
export { useBrowseSetlists } from "./hooks/use-browse-setlists";
export {
  useGenre,
  useGenreArtists,
  useGenreAlbums,
  useGenreSongs,
} from "./hooks/use-genre";
export {
  useArtist,
  useArtistAlbums,
  useArtistGenres,
  useArtistSongs,
} from "./hooks/use-artist";
export { useAlbum, useAlbumSongs } from "./hooks/use-album";
export { useSetlist, useSetlistSongs, useSetlistPreviews } from "./hooks/use-setlist";
export { useSong } from "./hooks/use-song";
export {
  useCollectionSongs,
  type BulkCollectionKind,
  type CollectionSong,
} from "./hooks/use-collection-songs";
export { useFetchSongCharts } from "./hooks/use-song-charts";
export { getSongLyrics } from "./song-lyrics";
export { useFetchSongLyrics } from "./hooks/use-song-lyrics";
export { useRecentCharts } from "./hooks/use-recent-charts";
export { useSearchSongs } from "./hooks/use-search-songs";
export { useSearchArtists } from "./hooks/use-search-artists";
export { useSearchAlbums } from "./hooks/use-search-albums";
export { useSearchGenres } from "./hooks/use-search-genres";
export { useSearchSetlists } from "./hooks/use-search-setlists";
export { useSuggest, useResolveSuggest } from "./hooks/use-suggest";
export { useConfig } from "./hooks/use-config";
export { useLibrarySongs } from "./hooks/use-library-songs";
export { getAvailableLibraryLyrics, getLibraryLyrics } from "./library-lyrics";
export {
  useFetchAvailableLibraryLyrics,
  useFetchLibraryLyrics,
} from "./hooks/use-library-lyrics";
