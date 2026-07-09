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
export { useAllAuthors } from "./hooks/use-all-authors";
export { useBrowseAlbums } from "./hooks/use-browse-albums";
export { useBrowseSetlists } from "./hooks/use-browse-setlists";
export {
  useGenre,
  useGenreArtists,
  useGenreAlbums,
  useGenreSongs,
} from "./hooks/use-genre";
export { useArtist, useArtistAlbums, useArtistGenres } from "./hooks/use-artist";
export { useAlbum, useAlbumSongs } from "./hooks/use-album";
export { useSetlist, useSetlistSongs, useSetlistPreviews } from "./hooks/use-setlist";
export { useSong } from "./hooks/use-song";
export { useRecentCharts } from "./hooks/use-recent-charts";
export { useSearch } from "./hooks/use-search";
export { useSuggest } from "./hooks/use-suggest";
export { useConfig } from "./hooks/use-config";
