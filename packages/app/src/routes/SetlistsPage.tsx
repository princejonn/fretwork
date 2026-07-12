import { useBrowseSetlists } from "@fretwork/api-client";
import { BrowseRow, CollageCard, CoverCard, GRID_PAGE_MAX_WIDTH } from "@fretwork/ui";
import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { groupSections } from "@fretwork/core";

// The setlists catalog: franchise sections (Guitar Hero → Rock Band → Other → Community) the API
// returns pre-sorted. Small + curated, so we pull the lot (250) with no paging / A–Z / sort.
export const SetlistsPage = () => {
  const { t } = useTranslation();
  const tk = t as unknown as (key: string) => string;
  const navigate = useNavigate();
  const setlists = useBrowseSetlists({ pageSize: 200 });

  const sections = groupSections(
    setlists.data?.data ?? [],
    (s) => s.series ?? "community",
  );

  return (
    <Box sx={{ maxWidth: GRID_PAGE_MAX_WIDTH, mx: "auto" }}>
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
        sections.map((section) => {
          // One card type per section (grid), never mixed: community setlists have no box art, so
          // they get the horizontal collage row; official games get portrait box-art covers.
          const isCommunity = section.key === "community";
          return (
            <BrowseRow
              key={section.key}
              title={tk(`series.${section.key}`)}
              minColWidth={isCommunity ? 300 : undefined}
            >
              {section.items.map((setlist) =>
                isCommunity ? (
                  <CollageCard
                    key={setlist.id}
                    title={setlist.name}
                    subtitle={t("browse.songCount", { count: setlist.songCount })}
                    tiles={setlist.coverTiles}
                    onClick={() => navigate(`/setlists/${setlist.id}`)}
                  />
                ) : (
                  <CoverCard
                    key={setlist.id}
                    title={setlist.name}
                    subtitle={t("browse.songCount", { count: setlist.songCount })}
                    imageUrl={setlist.artUrl}
                    onClick={() => navigate(`/setlists/${setlist.id}`)}
                  />
                ),
              )}
            </BrowseRow>
          );
        })
      )}
    </Box>
  );
};
