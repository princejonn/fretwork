import AlbumIcon from "@mui/icons-material/Album";
import CategoryIcon from "@mui/icons-material/Category";
import FestivalIcon from "@mui/icons-material/Festival";
import HomeIcon from "@mui/icons-material/Home";
import PersonIcon from "@mui/icons-material/Person";
import QueueMusicIcon from "@mui/icons-material/QueueMusic";
import SearchIcon from "@mui/icons-material/Search";
import SettingsIcon from "@mui/icons-material/Settings";
import type { NavEntry } from "@fretwork/ui";
import { useTranslation } from "react-i18next";

// Sidebar nav (Spotify-like), labels translated, grouped by dividers: primary (home/search),
// curated (festival/setlists), the catalog dimensions (artists/albums/genres), then settings.
// Language stays pinned to the very bottom (the shell's footer).
export const useNavItems = (): NavEntry[] => {
  const { t } = useTranslation();
  return [
    { label: t("nav.home"), path: "/", icon: <HomeIcon /> },
    { label: t("nav.search"), path: "/search", icon: <SearchIcon /> },
    { divider: true },
    { label: t("nav.festival"), path: "/festival", icon: <FestivalIcon /> },
    { label: t("nav.setlists"), path: "/setlists", icon: <QueueMusicIcon /> },
    { divider: true },
    { label: t("nav.artists"), path: "/artists", icon: <PersonIcon /> },
    { label: t("nav.albums"), path: "/albums", icon: <AlbumIcon /> },
    { label: t("nav.genres"), path: "/genres", icon: <CategoryIcon /> },
    { divider: true },
    {
      label: t("nav.settings", { defaultValue: "Settings" }),
      path: "/settings",
      icon: <SettingsIcon />,
    },
  ];
};
