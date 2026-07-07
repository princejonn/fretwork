import { Box } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { CoverCard } from "./CoverCard";

const meta = {
  title: "Components/CoverCard",
  component: CoverCard,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <Box sx={{ width: 180 }}>
        <Story />
      </Box>
    ),
  ],
  args: { title: "Guitar Hero III", subtitle: "70 songs" },
} satisfies Meta<typeof CoverCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithBoxArt: Story = {
  args: { imageUrl: "https://picsum.photos/seed/gh3/300/400" },
};

export const NoArt: Story = {
  args: { imageUrl: null },
};
