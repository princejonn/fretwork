import { Box } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ListenSection } from "./ListenSection";

const meta = {
  title: "Components/ListenSection",
  component: ListenSection,
  parameters: { layout: "padded" },
  // ~1000px = the detail page's content width, so the lg two-up embed layout is visible on a wide
  // canvas (narrow the Storybook viewport to see them stack).
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 1000 }}>
        <Story />
      </Box>
    ),
  ],
  args: { songLabel: "Blurry" },
} satisfies Meta<typeof ListenSection>;

export default meta;
type Story = StoryObj<typeof meta>;

// Real embeds (a live track: "Blurry" — Puddle of Mudd) so the players actually load — two-up on lg.
export const Full: Story = {
  args: {
    links: [
      {
        provider: "appleMusic",
        url: "https://music.apple.com/us/album/blurry/1450664881?i=1450664888&uo=4",
        embedUrl:
          "https://embed.music.apple.com/us/album/blurry/1450664881?i=1450664888&uo=4",
      },
      {
        provider: "deezer",
        url: "https://www.deezer.com/track/623731972",
        embedUrl: "https://widget.deezer.com/widget/dark/track/623731972",
      },
      {
        provider: "spotify",
        url: "https://open.spotify.com/x",
        embedUrl: null,
      },
      {
        provider: "youtube",
        url: "https://youtube.com/x",
        embedUrl: null,
      },
      { provider: "tidal", url: "https://tidal.com/x", embedUrl: null },
    ],
  },
};

// Both embeddable providers (Apple + Deezer) — the two-up player layout on lg (stacks below).
export const BothEmbeds: Story = {
  args: {
    links: [
      {
        provider: "appleMusic",
        url: "https://music.apple.com/us/album/blurry/1450664881?i=1450664888&uo=4",
        embedUrl:
          "https://embed.music.apple.com/us/album/blurry/1450664881?i=1450664888&uo=4",
      },
      {
        provider: "deezer",
        url: "https://www.deezer.com/track/623731972",
        embedUrl: "https://widget.deezer.com/widget/dark/track/623731972",
      },
    ],
  },
};

export const LinksOnly: Story = {
  args: {
    links: [
      {
        provider: "spotify",
        url: "https://open.spotify.com/x",
        embedUrl: null,
      },
      {
        provider: "tidal",
        url: "https://tidal.com/x",
        embedUrl: null,
      },
      {
        provider: "soundcloud",
        url: "https://soundcloud.com/x",
        embedUrl: null,
      },
    ],
  },
};

export const PreviewOnly: Story = {
  args: {
    links: [
      {
        provider: "deezer",
        url: "https://deezer.com/x",
        embedUrl: null,
      },
    ],
  },
};
