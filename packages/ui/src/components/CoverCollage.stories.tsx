import { Box } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { CoverCollage } from "./CoverCollage";

const seed = (n: string) => `https://picsum.photos/seed/${n}/200/200`;

const meta = {
  title: "Components/CoverCollage",
  component: CoverCollage,
  parameters: { layout: "centered" },
  // The collage fills its parent — give the story a fixed, clipped tile.
  decorators: [
    (Story) => (
      <Box sx={{ width: 160, height: 160, borderRadius: 2, overflow: "hidden" }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof CoverCollage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Four: Story = {
  args: { tiles: [seed("a"), seed("b"), seed("c"), seed("d")] },
};

export const Three: Story = {
  args: { tiles: [seed("a"), seed("b"), seed("c")] },
};

export const Two: Story = {
  args: { tiles: [seed("a"), seed("b")] },
};

export const One: Story = {
  args: { tiles: [seed("a")] },
};

export const Empty: Story = {
  args: { tiles: [] },
};
