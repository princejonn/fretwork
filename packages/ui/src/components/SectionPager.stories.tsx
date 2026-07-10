import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { SectionPager } from "./SectionPager";

const meta = {
  title: "Layout/SectionPager",
  component: SectionPager,
} satisfies Meta<typeof SectionPager>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Steps through a search section's pages in local state (arrows disable at the ends). */
export const Interactive: Story = {
  args: { page: 1, totalPages: 5, onChange: () => undefined },
  render: (args) => {
    const [page, setPage] = useState(args.page);
    return (
      <SectionPager
        {...args}
        page={page}
        onChange={setPage}
      />
    );
  },
};
