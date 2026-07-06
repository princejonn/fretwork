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
  args: {
    provider: "deezer",
    // about:blank so the story renders the frame chrome without a network call.
    embedUrl: "about:blank",
    title: "Preview player",
  },
} satisfies Meta<typeof EmbedPlayer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Deezer: Story = {};
export const AppleMusic: Story = { args: { provider: "appleMusic" } };
