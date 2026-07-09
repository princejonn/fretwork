import { Box, Chip, Stack, Typography } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { FilterSelect } from "./FilterSelect";
import { LetterBar } from "./LetterBar";
import { MediaCard } from "./MediaCard";
import { PaginationBar } from "./PaginationBar";
import { SearchLayout } from "./SearchLayout";
import { SongGrid } from "./SongGrid";
import { SortButtons, type SortValue } from "./SortButtons";

const noop = () => {};

const sortOptions = [
  { value: "popularity", label: "Popularity" },
  { value: "songCount", label: "Songs" },
  { value: "name", label: "Name" },
];

const sortBar = (value: SortValue[]) => (
  <SortButtons
    options={sortOptions}
    value={value}
    onCycle={noop}
    relevanceLabel="Relevance"
    onRelevance={noop}
    clearLabel="Clear sort"
  />
);

const grid = (
  <SongGrid>
    {Array.from({ length: 12 }, (_, i) => (
      <MediaCard
        key={i}
        title={`Artist ${i + 1}`}
        subtitle="128 songs"
        imageUrl={null}
        onClick={noop}
      />
    ))}
  </SongGrid>
);

const meta = {
  title: "Layout/SearchLayout",
  component: SearchLayout,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SearchLayout>;
export default meta;

type Story = StoryObj<typeof meta>;

// A plain list page (Artists/Albums/Genres): hero search + sort + A–Z rail + grid.
export const BrowseList: Story = {
  args: {
    title: "Artists",
    search: "",
    onSearchChange: noop,
    searchPlaceholder: "Search artists…",
    sort: sortBar([]),
    letterBar: (
      <LetterBar
        value={null}
        onChange={noop}
      />
    ),
    children: grid,
    footer: (
      <PaginationBar
        page={1}
        totalPages={9}
        onChange={noop}
      />
    ),
  },
};

// The advanced Search page: the SAME frame, with extra filter knobs between the search and the sort.
export const AdvancedSearch: Story = {
  args: {
    title: "Advanced search",
    search: "",
    onSearchChange: noop,
    searchPlaceholder: "Search the whole catalog…",
    filters: (
      <Box sx={{ p: 2, bgcolor: "background.paper", borderRadius: 2 }}>
        <Stack spacing={2}>
          <Box>
            <Typography
              variant="overline"
              color="text.secondary"
              sx={{ display: "block", mb: 1 }}
            >
              Details
            </Typography>
            <Stack
              direction="row"
              sx={{ flexWrap: "wrap", gap: 1 }}
            >
              <FilterSelect
                label="Artist"
                options={[]}
                value={[]}
                onChange={noop}
              />
              <FilterSelect
                label="Album"
                options={[]}
                value={[]}
                onChange={noop}
              />
              <FilterSelect
                label="Genre"
                options={[]}
                value={[]}
                onChange={noop}
              />
            </Stack>
          </Box>
          <Box>
            <Typography
              variant="overline"
              color="text.secondary"
              sx={{ display: "block", mb: 1 }}
            >
              Chart
            </Typography>
            <Stack
              direction="row"
              sx={{ flexWrap: "wrap", gap: 1 }}
            >
              <FilterSelect
                label="Instruments"
                options={[]}
                value={[]}
                onChange={noop}
              />
              <FilterSelect
                label="Difficulties"
                options={[]}
                value={[]}
                onChange={noop}
              />
            </Stack>
          </Box>
        </Stack>
      </Box>
    ),
    sort: sortBar([{ field: "name", dir: "asc" }]),
    sortAction: (
      <Chip
        label="Clear"
        variant="outlined"
        onClick={noop}
      />
    ),
    children: grid,
    footer: (
      <PaginationBar
        page={1}
        totalPages={20}
        onChange={noop}
      />
    ),
  },
};

// A page with search but no sort/filters (e.g. Festival / Setlists) — just the hero search + content.
export const SearchOnly: Story = {
  args: {
    title: "Festival",
    search: "",
    onSearchChange: noop,
    searchPlaceholder: "Search festival songs…",
    children: grid,
    footer: (
      <PaginationBar
        page={1}
        totalPages={5}
        onChange={noop}
      />
    ),
  },
};

// The real Search page: NO title and NO hero (searching lives in the global AppShell bar) — just the
// sort bar over the results.
export const NoTitleNoHero: Story = {
  args: {
    sort: sortBar([{ field: "popularity", dir: "desc" }]),
    children: grid,
    footer: (
      <PaginationBar
        page={1}
        totalPages={20}
        onChange={noop}
      />
    ),
  },
};
