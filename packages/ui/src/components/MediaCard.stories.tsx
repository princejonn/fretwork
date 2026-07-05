import { Box } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MediaCard } from "./MediaCard";

const meta = {
  title: "Components/MediaCard",
  component: MediaCard,
  parameters: { layout: "centered" },
  // Cards are grid tiles — constrain the width so the story reads like the app.
  decorators: [
    (Story) => (
      <Box sx={{ width: 200 }}>
        <Story />
      </Box>
    ),
  ],
  args: { title: "Metallica", subtitle: "192 songs" },
} satisfies Meta<typeof MediaCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithArt: Story = {
  args: { imageUrl: "https://picsum.photos/seed/metallica/300/300" },
};

export const NoArt: Story = {
  args: { imageUrl: null },
};

export const LongTitle: Story = {
  args: {
    title: "A Very Long Artist Name That Should Truncate",
    subtitle: "3 songs",
    imageUrl: "https://picsum.photos/seed/long/300/300",
  },
};

export const NoSubtitle: Story = {
  args: { subtitle: null, imageUrl: "https://picsum.photos/seed/nosub/300/300" },
};
