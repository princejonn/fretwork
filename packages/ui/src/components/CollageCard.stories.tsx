import { Box } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { CollageCard } from "./CollageCard";

const seed = (n: string) => `https://picsum.photos/seed/${n}/100/100`;

const meta = {
  title: "Components/CollageCard",
  component: CollageCard,
  parameters: { layout: "centered" },
  // A horizontal row — give it a list-width container.
  decorators: [
    (Story) => (
      <Box sx={{ width: 340 }}>
        <Story />
      </Box>
    ),
  ],
  args: { title: "Rock Band Network", subtitle: "2010 songs" },
} satisfies Meta<typeof CollageCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FourCovers: Story = {
  args: { tiles: [seed("a"), seed("b"), seed("c"), seed("d")] },
};

export const OneCover: Story = {
  args: { tiles: [seed("a")] },
};

export const NoCovers: Story = {
  args: { tiles: [] },
};
