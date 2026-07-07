import { Box, Typography } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { SortableList, type SortableListItem } from "./SortableList";

interface Author extends SortableListItem {
  name: string;
}

const Demo = () => {
  const [items, setItems] = useState<Author[]>([
    { id: "1", name: "Harmonix" },
    { id: "2", name: "Neversoft" },
    { id: "3", name: "CustomsForever" },
  ]);
  return (
    <Box sx={{ width: 320 }}>
      <SortableList
        items={items}
        onReorder={setItems}
        renderItem={(a) => <Typography>{a.name}</Typography>}
      />
    </Box>
  );
};

const meta: Meta = {
  title: "Components/SortableList",
  parameters: { layout: "centered" },
};
export default meta;

export const Default: StoryObj = { render: () => <Demo /> };
