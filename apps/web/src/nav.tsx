import AlbumIcon from "@mui/icons-material/Album";
import CategoryIcon from "@mui/icons-material/Category";
import FestivalIcon from "@mui/icons-material/Festival";
import HomeIcon from "@mui/icons-material/Home";
import PersonIcon from "@mui/icons-material/Person";
import QueueMusicIcon from "@mui/icons-material/QueueMusic";
import SearchIcon from "@mui/icons-material/Search";
import type { NavItem } from "@fretwork/ui";
import { useTranslation } from "react-i18next";

// Sidebar nav (Spotify-like), labels translated. Only Home is wired in M0; the rest are placeholders
// for later milestones so the shell reads complete.
export const useNavItems = (): NavItem[] => {
  const { t } = useTranslation();
  return [
    { label: t("nav.home"), path: "/", icon: <HomeIcon /> },
    { label: t("nav.search"), path: "/search", icon: <SearchIcon /> },
    { label: t("nav.genres"), path: "/genres", icon: <CategoryIcon /> },
    { label: t("nav.artists"), path: "/artists", icon: <PersonIcon /> },
    { label: t("nav.albums"), path: "/albums", icon: <AlbumIcon /> },
    { label: t("nav.setlists"), path: "/setlists", icon: <QueueMusicIcon /> },
    { label: t("nav.festival"), path: "/festival", icon: <FestivalIcon /> },
  ];
};
