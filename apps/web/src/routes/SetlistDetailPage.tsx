import { useSetlist, useSetlistPreviews, useSetlistSongs } from "@fretwork/api-client";
import type { SetlistSongItem } from "@fretwork/contract";
import {
  Breadcrumbs,
  BrowseRow,
  DetailHeader,
  MediaCard,
  PaginationBar,
} from "@fretwork/ui";
import { Box, Button } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

export const SetlistDetailPage = () => {
  const { t } = useTranslation();
  const tk = t as unknown as (key: string) => string;
  const navigate = useNavigate();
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
    const songKey = song.songKey; // null for setlist entries with no chart in our catalog
    return (
      <MediaCard
        key={song.songId ?? `${song.name}-${index}`}
        title={song.name}
        subtitle={song.artist}
        imageUrl={song.artUrl}
        onClick={
          songKey ? () => navigate(`/songs/${encodeURIComponent(songKey)}`) : undefined
        }
      />
    );
  };

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto" }}>
      <Breadcrumbs
        items={[
          { label: t("nav.home"), path: "/" },
          { label: t("nav.setlists"), path: "/setlists" },
          { label: detail?.name ?? "" },
        ]}
        onNavigate={navigate}
      />

      <DetailHeader
        loading={setlist.isPending}
        title={detail?.name}
        subtitle={detail && t("browse.songCount", { count: detail.songCount })}
        imageUrl={detail?.artUrl ?? null}
      />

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
