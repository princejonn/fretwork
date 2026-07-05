import { useSearch } from "@fretwork/api-client";
import { BrowseRow, MediaCard, SearchField } from "@fretwork/ui";
import { Box, Typography } from "@mui/material";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useBrowseControls } from "../useBrowseControls";

// The dedicated (advanced) search — a free-text query over the song catalog, results into song
// detail. Facets (instruments/difficulty/flags/sort) layer on next; the query is the core.
export const SearchPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { value, setValue, search } = useBrowseControls("relevance");

  const request = useMemo(
    () => ({ query: search || undefined, page: 1, pageSize: 50 }),
    [search],
  );
  const results = useSearch(request, Boolean(search));

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Typography
        variant="h4"
        sx={{ mb: 3, fontWeight: 700 }}
      >
        {t("nav.search")}
      </Typography>
      <Box sx={{ mb: 4 }}>
        <SearchField
          value={value}
          onChange={setValue}
          placeholder={t("search.placeholder")}
        />
      </Box>

      {!search ? (
        <Typography color="text.secondary">{t("search.prompt")}</Typography>
      ) : (
        <BrowseRow
          loading={results.isPending}
          error={results.isError}
          emptyText={t("browse.noMatches")}
        >
          {results.data?.data.map((song) => (
            <MediaCard
              key={song.songKey}
              title={song.name}
              subtitle={[song.artist, song.year].filter(Boolean).join(" · ")}
              imageUrl={song.artUrl}
              onClick={() => navigate(`/songs/${encodeURIComponent(song.songKey)}`)}
            />
          ))}
        </BrowseRow>
      )}
    </Box>
  );
};
