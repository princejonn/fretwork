import { Box } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SongCard, type SongCardInstrument } from "./SongCard";

// The "what you'd get" instruments, tiered: guitar required (green), bass wanted (purple), drums plain.
const INSTRUMENTS: SongCardInstrument[] = [
  {
    key: "guitar",
    label: "Guitar",
    iconUrl: "https://static.enchor.us/instrument-guitar.png",
    highlight: "match",
    difficulties: ["easy", "medium", "hard", "expert"],
    rating: 6,
  },
  {
    key: "bass",
    label: "Bass",
    iconUrl: "https://static.enchor.us/instrument-bass.png",
    highlight: "preferred",
    difficulties: ["hard", "expert"],
    rating: 4,
  },
  {
    key: "drums",
    label: "Drums",
    iconUrl: "https://static.enchor.us/instrument-drums.png",
    difficulties: ["expert"],
    rating: 5,
  },
  {
    key: "vocals",
    label: "Vocals",
    iconUrl: "https://static.enchor.us/instrument-vocals.png",
    difficulties: ["easy", "medium", "hard", "expert"],
    rating: null,
  },
];

const meta = {
  title: "Components/SongCard",
  component: SongCard,
  // The card is a horizontal row — frame it near the real desktop tile width (grid is 1/2/3 cols).
  decorators: [
    (Story) => (
      <Box sx={{ width: 400, maxWidth: "100%" }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    title: "Through the Fire and Flames",
    subtitle: "DragonForce · Inhuman Rampage",
    imageUrl: "https://picsum.photos/seed/song/128",
    instruments: INSTRUMENTS,
    difficulty: ["easy", "medium", "hard", "expert"],
    difficultyLabel: "Difficulties: Easy, Medium, Hard, Expert",
    instrumentsLabel: "Instrument difficulty and intensity",
    playable: true,
    playState: "idle",
    playLabel: "Play",
    pauseLabel: "Pause",
    selectLabel: "Select for download",
    inLibraryLabel: "In your library",
    onOpen: () => {},
    onToggle: () => {},
    onSelectChange: () => {},
  },
} satisfies Meta<typeof SongCard>;

export default meta;
type Story = StoryObj<typeof meta>;

// ─── Playback (rides the app-wide player) ──────────────────────────────────────────────────────
/** The resting state: art + instruments + a play control that appears on hover. */
export const Default: Story = {};
/** Currently playing — pause icon + a progress ring on the art button. */
export const Playing: Story = { args: { playState: "playing", progress: 45 } };
/** Buffering after a click (loading the preview clip). */
export const Loading: Story = { args: { playState: "loading" } };
/** No preview exists for the song → no play control at all. */
export const NoPreview: Story = { args: { playable: false } };

// ─── Content variants ──────────────────────────────────────────────────────────────────────────
/** Proxy has no art → music-note placeholder. */
export const NoArt: Story = { args: { imageUrl: null } };
/** No settings / no matching chart → the "what you get" instrument row is hidden. */
export const NoInstruments: Story = { args: { instruments: [], difficulty: [] } };
/** A sparser chart — only Hard + Expert charted → "HX" badge. */
export const HardExpertOnly: Story = {
  args: { difficulty: ["hard", "expert"], difficultyLabel: "Difficulties: Hard, Expert" },
};
/** Expert-only chart → "X". */
export const ExpertOnly: Story = {
  args: { difficulty: ["expert"], difficultyLabel: "Difficulties: Expert" },
};
/** Long title/artist/album truncate to one line each. */
export const LongText: Story = {
  args: {
    title: "A Very Long Song Title That Should Truncate Cleanly On One Line",
    subtitle: "An Artist With A Long Name · An Equally Long Album Title Here",
  },
};

// ─── Bulk-download selection (subscription) ────────────────────────────────────────────────────
/** Selection mode on → a checkbox in the trailing slot. */
export const Selectable: Story = { args: { selectable: true } };
/** Selected for a bulk download. */
export const Selected: Story = { args: { selectable: true, selected: true } };

// ─── Library ownership (desktop / Electron library scan) ───────────────────────────────────────
/** Already in the local library → a green "downloaded" badge. */
export const InLibrary: Story = { args: { inLibrary: true } };
/** Owned song while selection mode is on → the badge replaces the checkbox (can't re-select it). */
export const InLibrarySelectable: Story = {
  args: { selectable: true, inLibrary: true },
};

// ─── Setlist provenance ────────────────────────────────────────────────────────────────────────
/** A setlist/wiki entry with no chart in our catalog: no play, no instruments, not clickable. */
export const Unmatched: Story = {
  args: { playable: false, instruments: [], onOpen: undefined },
};

// ─── Everything at once (playing + selectable + instruments) ───────────────────────────────────
export const Showcase: Story = {
  args: { playState: "playing", progress: 60, selectable: true, selected: true },
};
