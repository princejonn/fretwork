import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack, Typography } from "@mui/material";
import { AdvancedFilters } from "./AdvancedFilters";

const meta = {
  title: "Inputs/AdvancedFilters",
  component: AdvancedFilters,
} satisfies Meta<typeof AdvancedFilters>;

export default meta;
type Story = StoryObj<typeof meta>;

const knobs = (
  <Stack spacing={1}>
    <Typography color="text.secondary">Advanced filter knobs live here…</Typography>
  </Stack>
);

/** Default state on the search page: the knobs are tucked away behind the header bar. */
export const Collapsed: Story = {
  args: { children: knobs },
};

/** How a deep-linked filtered search (`?inst=…`) arrives — expanded so the active facets are visible. */
export const OpenByDefault: Story = {
  args: { defaultOpen: true, children: knobs },
};
