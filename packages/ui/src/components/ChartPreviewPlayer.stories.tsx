import { Box } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChartPreviewPlayer } from "./ChartPreviewPlayer";

// SPIKE story — loads a real chart straight from enchor's CDN (CORS allows it). The classic:
// "Through the Fire and Flames" — DragonForce (guitar / expert). It renders the note highway in sync
// with the song audio; use the player's own controls to play/seek/fullscreen.
const meta = {
  title: "Spike/ChartPreviewPlayer",
  component: ChartPreviewPlayer,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%", maxWidth: 900, aspectRatio: "16 / 9", mx: "auto" }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    sngUrl: "https://files.enchor.us/08c69f283564cd84758b76498c953485.sng",
    instrument: "guitar",
    difficulty: "expert",
  },
} satisfies Meta<typeof ChartPreviewPlayer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ThroughTheFireAndFlames: Story = {};

export const Drums: Story = { args: { instrument: "drums" } };
