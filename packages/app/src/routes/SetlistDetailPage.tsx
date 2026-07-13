import { useSetlist, useSetlistPreviews, useSetlistSongs } from "@fretwork/api-client";
import type { SetlistSongItem } from "@fretwork/contract";
import {
  Breadcrumbs,
  BrowseRow,
  DetailHeader,
  GRID_PAGE_MAX_WIDTH,
  PaginationBar,
  SONG_CARD_MIN_WIDTH,
} from "@fretwork/ui";
import { Box, Button } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { useHistoryBack } from "../hooks/use-history-back";
import { BulkDownloadContainer } from "../containers/BulkDownloadContainer";
import { SongCardContainer } from "../containers/SongCardContainer";

export const SetlistDetailPage = () => {
  const { t } = useTranslation();
  const tk = t as unknown as (key: string) => string;
  const navigate = useNavigate();
  const { goBack, canGoBack } = useHistoryBack();
  const id = useParams().setlistId ?? "";

  const setlist = useSetlist(id);
  const detail = setlist.data;
  const children = detail?.children ?? [];
  const isParent = children.length > 0;

  // Parent → per-child role-section previews; leaf/child → its own paged song list.
  const previews = useSetlistPreviews(isParent ? children.map((c) => c.id) : []);
  const [page, setPage] = useState(1);
  const songs = useSetlistSongs(detail && !isParent ? id : "", page);

  const songCard = (song: SetlistSongItem, index: number) => {
    const songId = song.songId; // null for setlist entries with no chart in our catalog
    return (
      <SongCardContainer
        key={songId ?? `${song.name}-${index}`}
        id={songId ?? `${song.name}-${index}`}
        title={song.name}
        subtitle={[song.artist, song.album].filter(Boolean).join(" · ")}
        imageUrl={song.artUrl}
        charts={song.charts}
        hasPreview={song.hasPreview}
        onOpen={songId ? () => navigate(`/songs/${songId}`) : undefined}
      />
    );
  };

  return (
    <Box sx={{ maxWidth: GRID_PAGE_MAX_WIDTH, mx: "auto" }}>
      <Breadcrumbs
        items={[
          { label: t("nav.home"), path: "/" },
          { label: t("nav.setlists"), path: "/setlists" },
          { label: detail?.name ?? "" },
        ]}
        onNavigate={navigate}
        onBack={goBack}
        canGoBack={canGoBack}
      />

      <DetailHeader
        loading={setlist.isPending}
        title={detail?.name}
        subtitle={detail && t("browse.songCount", { count: detail.songCount })}
        imageUrl={detail?.artUrl ?? null}
        imageTiles={detail?.coverTiles}
      >
        {detail ? (
          <BulkDownloadContainer
            kind="setlist"
            id={id}
          />
        ) : null}
      </DetailHeader>

      {isParent ? (
        children.map((child, index) => {
          const preview = previews[index];
          const items = preview?.data?.data ?? [];
          const more = child.songCount > items.length;
          return (
            <BrowseRow
              key={child.id}
              title={child.role ? tk(`role.${child.role}`) : child.name}
              action={
                more ? (
                  <Button
                    size="small"
                    onClick={() => navigate(`/setlists/${child.id}`)}
                  >
                    {t("browse.songCount", { count: child.songCount })} →
                  </Button>
                ) : undefined
              }
              loading={preview?.isPending}
              error={preview?.isError}
              minColWidth={SONG_CARD_MIN_WIDTH}
            >
              {items.map(songCard)}
            </BrowseRow>
          );
        })
      ) : (
        <>
          <BrowseRow
            title={t("browse.songs")}
            loading={songs.isPending}
            error={songs.isError}
            minColWidth={SONG_CARD_MIN_WIDTH}
          >
            {songs.data?.data.map(songCard)}
          </BrowseRow>
          <PaginationBar
            page={page}
            totalPages={songs.data?.totalPages ?? 1}
            onChange={setPage}
          />
        </>
      )}
    </Box>
  );
};
