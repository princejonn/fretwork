import { Paper } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { InstrumentDetailTable } from "./InstrumentDetailTable";

const icon = (k: string) => `https://static.enchor.us/instrument-${k}.png`;

const meta = {
  title: "Components/InstrumentDetailTable",
  component: InstrumentDetailTable,
  // Frame it like the popover it lives in.
  decorators: [
    (Story) => (
      <Paper
        elevation={3}
        sx={{ display: "inline-block" }}
      >
        <Story />
      </Paper>
    ),
  ],
  args: {
    instruments: [
      {
        key: "guitar",
        label: "Guitar",
        iconUrl: icon("guitar"),
        difficulties: ["easy", "medium", "hard", "expert"],
        rating: 6,
      },
      {
        key: "bass",
        label: "Bass",
        iconUrl: icon("bass"),
        difficulties: ["hard", "expert"],
        rating: 4,
      },
      {
        key: "drums",
        label: "Drums",
        iconUrl: icon("drums"),
        difficulties: ["expert"],
        rating: 5,
      },
      {
        key: "vocals",
        label: "Vocals",
        iconUrl: icon("vocals"),
        difficulties: ["easy", "medium", "hard", "expert"],
        rating: null,
      },
    ],
  },
} satisfies Meta<typeof InstrumentDetailTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
