import { useBrowseSetlists } from "@fretwork/api-client";
import type { BrowseSetlist } from "@fretwork/contract";
import { BrowseRow, MediaCard } from "@fretwork/ui";
import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

// The festival catalog (its own menu item, kept out of /setlists): the rotating "Free Today" (daily)
// on top, the permanent setlists below. Small, so pull the lot (250).
export const FestivalPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setlists = useBrowseSetlists({ category: "festival", pageSize: 256 });

  const items = setlists.data?.data ?? [];
  const daily = items.filter((s) => s.role === "daily");
  const rest = items.filter((s) => s.role !== "daily");

  const card = (setlist: BrowseSetlist) => (
    <MediaCard
      key={setlist.id}
      title={setlist.name}
      subtitle={t("browse.songCount", { count: setlist.songCount })}
      imageUrl={setlist.artUrl}
      onClick={() => navigate(`/setlists/${setlist.id}`)}
    />
  );

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Typography
        variant="h4"
        sx={{ mb: 4, fontWeight: 700 }}
      >
        {t("nav.festival")}
      </Typography>

      {setlists.isPending || setlists.isError ? (
        <BrowseRow
          loading={setlists.isPending}
          error={setlists.isError}
        />
      ) : (
        <>
          {daily.length > 0 && (
            <BrowseRow title={t("festival.freeToday")}>{daily.map(card)}</BrowseRow>
          )}
          {rest.length > 0 && (
            <BrowseRow title={t("nav.setlists")}>{rest.map(card)}</BrowseRow>
          )}
        </>
      )}
    </Box>
  );
};
