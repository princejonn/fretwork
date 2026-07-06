import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { PaginationBar } from "./PaginationBar";

const meta = {
  title: "Components/PaginationBar",
  component: PaginationBar,
} satisfies Meta<typeof PaginationBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  args: { page: 1, totalPages: 380, onChange: () => undefined },
  render: (args) => {
    const [page, setPage] = useState(args.page);
    const [pageSize, setPageSize] = useState(100);
    return (
      <PaginationBar
        {...args}
        page={page}
        onChange={setPage}
        pageSize={pageSize}
        pageSizeOptions={[25, 50, 75, 100, 125, 150, 175, 200, 225, 250]}
        onPageSizeChange={setPageSize}
      />
    );
  },
};
