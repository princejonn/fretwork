import AlbumIcon from "@mui/icons-material/Album";
import CategoryIcon from "@mui/icons-material/Category";
import FestivalIcon from "@mui/icons-material/Festival";
import HomeIcon from "@mui/icons-material/Home";
import LibraryMusicIcon from "@mui/icons-material/LibraryMusic";
import PersonIcon from "@mui/icons-material/Person";
import QueueMusicIcon from "@mui/icons-material/QueueMusic";
import SettingsIcon from "@mui/icons-material/Settings";
import type { NavEntry } from "@fretwork/ui";
import { useTranslation } from "react-i18next";
import { usePlatform } from "../platform/platform-context";

// Sidebar nav (Spotify-like), labels translated, grouped by dividers: home, curated
// (festival/setlists), the catalog dimensions (artists/albums/genres), then settings. Search is NOT a
// nav item — it's the global search bar in the top bar, always available. Language stays pinned to the
// very bottom (the shell's footer).
export const useNavItems = (): NavEntry[] => {
  const { t } = useTranslation();
  // The local Library is desktop-only — shown iff the host provides a library scanner.
  const { libraryScanner } = usePlatform();
  return [
    { label: t("nav.home"), path: "/", icon: <HomeIcon /> },
    ...(libraryScanner
      ? [{ label: t("nav.library"), path: "/library", icon: <LibraryMusicIcon /> }]
      : []),
    { divider: true },
    { label: t("nav.festival"), path: "/festival", icon: <FestivalIcon /> },
    { label: t("nav.setlists"), path: "/setlists", icon: <QueueMusicIcon /> },
    { divider: true },
    { label: t("nav.artists"), path: "/artists", icon: <PersonIcon /> },
    { label: t("nav.albums"), path: "/albums", icon: <AlbumIcon /> },
    { label: t("nav.genres"), path: "/genres", icon: <CategoryIcon /> },
    { divider: true },
    {
      label: t("nav.settings"),
      path: "/settings",
      icon: <SettingsIcon />,
    },
  ];
};
