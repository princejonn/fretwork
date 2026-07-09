import AlbumIcon from "@mui/icons-material/Album";
import CategoryIcon from "@mui/icons-material/Category";
import HomeIcon from "@mui/icons-material/Home";
import PersonIcon from "@mui/icons-material/Person";
import SearchIcon from "@mui/icons-material/Search";
import { Typography } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppShell, type NavItem } from "./AppShell";
import { SearchField } from "./SearchField";

const navItems: NavItem[] = [
  { label: "Home", path: "/", icon: <HomeIcon /> },
  { label: "Search", path: "/search", icon: <SearchIcon /> },
  { label: "Genres", path: "/genres", icon: <CategoryIcon /> },
  { label: "Artists", path: "/artists", icon: <PersonIcon /> },
  { label: "Albums", path: "/albums", icon: <AlbumIcon /> },
];

const meta = {
  title: "Layout/AppShell",
  component: AppShell,
  parameters: { layout: "fullscreen" },
  args: {
    navItems,
    activePath: "/",
    children: (
      <Typography
        variant="h4"
        sx={{ fontWeight: 700 }}
      >
        Main content area
      </Typography>
    ),
  },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// The global search slot: a sticky top bar on desktop, an expanding search-icon field on mobile
// (flip the viewport toolbar to compare). The app injects the real input; here it's a plain SearchField.
export const WithSearch: Story = {
  args: {
    activePath: "/search",
    search: (
      <SearchField
        value=""
        onChange={() => undefined}
        placeholder="Search the catalog…"
      />
    ),
  },
};
