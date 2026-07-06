import { useBrowseSetlists } from "@fretwork/api-client";
import { BrowseRow, MediaCard } from "@fretwork/ui";
import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { groupSections } from "../group-sections";

// Portrait game-case cover ratio for the official games (community lists stay square — no covers).
const COVER_ASPECT = "3 / 4";

// The setlists catalog: franchise sections (Guitar Hero → Rock Band → Other → Community) the API
// returns pre-sorted. Small + curated, so we pull the lot (250) with no paging / A–Z / sort.
export const SetlistsPage = () => {
  const { t } = useTranslation();
  const tk = t as unknown as (key: string) => string;
  const navigate = useNavigate();
  const setlists = useBrowseSetlists({ pageSize: 250 });

  const sections = groupSections(
    setlists.data?.data ?? [],
    (s) => s.series ?? "community",
  );

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Typography
        variant="h4"
        sx={{ mb: 4, fontWeight: 700 }}
      >
        {t("nav.setlists")}
      </Typography>

      {setlists.isPending || setlists.isError || sections.length === 0 ? (
        <BrowseRow
          loading={setlists.isPending}
          error={setlists.isError}
        />
      ) : (
        sections.map((section) => (
          <BrowseRow
            key={section.key}
            title={tk(`series.${section.key}`)}
          >
            {section.items.map((setlist) => {
              const isCommunity = section.key === "community";
              return (
                <MediaCard
                  key={setlist.id}
                  title={setlist.name}
                  subtitle={t("browse.songCount", { count: setlist.songCount })}
                  imageUrl={setlist.artUrl}
                  aspectRatio={isCommunity ? "1 / 1" : COVER_ASPECT}
                  imageOnly={!isCommunity}
                  onClick={() => navigate(`/setlists/${setlist.id}`)}
                />
              );
            })}
          </BrowseRow>
        ))
      )}
    </Box>
  );
};
