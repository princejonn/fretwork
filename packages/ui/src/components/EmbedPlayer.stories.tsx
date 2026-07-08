import { Box } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { EmbedPlayer } from "./EmbedPlayer";

const meta = {
  title: "Components/EmbedPlayer",
  component: EmbedPlayer,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 660 }}>
        <Story />
      </Box>
    ),
  ],
  // Real embed urls (a live track: "Blurry" — Puddle of Mudd) so the players actually load in
  // Storybook; the same public embed widgets the proxy computes in `embed-url.ts`.
  args: {
    provider: "deezer",
    embedUrl: "https://widget.deezer.com/widget/dark/track/623731972",
    title: "Blurry — Puddle of Mudd",
  },
} satisfies Meta<typeof EmbedPlayer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Deezer: Story = {};
export const AppleMusic: Story = {
  args: {
    provider: "appleMusic",
    embedUrl:
      "https://embed.music.apple.com/us/album/blurry/1450664881?i=1450664888&uo=4",
  },
};
