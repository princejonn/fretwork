import { Box } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ListenSection } from "./ListenSection";

const meta = {
  title: "Components/ListenSection",
  component: ListenSection,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 720 }}>
        <Story />
      </Box>
    ),
  ],
  args: { songLabel: "Enter Sandman" },
} satisfies Meta<typeof ListenSection>;

export default meta;
type Story = StoryObj<typeof meta>;

// Embeds use about:blank so the story doesn't hit the network.
export const Full: Story = {
  args: {
    links: [
      {
        provider: "appleMusic",
        url: "https://music.apple.com/x",
        embedUrl: "about:blank",
        previewUrl: "about:blank",
      },
      {
        provider: "deezer",
        url: "https://deezer.com/x",
        embedUrl: "about:blank",
        previewUrl: "about:blank",
      },
      {
        provider: "spotify",
        url: "https://open.spotify.com/x",
        embedUrl: null,
        previewUrl: null,
      },
      {
        provider: "youtube",
        url: "https://youtube.com/x",
        embedUrl: null,
        previewUrl: null,
      },
      { provider: "tidal", url: "https://tidal.com/x", embedUrl: null, previewUrl: null },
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
        previewUrl: null,
      },
      {
        provider: "napster",
        url: "https://napster.com/x",
        embedUrl: null,
        previewUrl: null,
      },
      {
        provider: "soundcloud",
        url: "https://soundcloud.com/x",
        embedUrl: null,
        previewUrl: null,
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
        previewUrl: "about:blank",
      },
    ],
  },
};
