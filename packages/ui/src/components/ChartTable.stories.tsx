import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChartTable } from "./ChartTable";

const inst = (key: string, label: string) => ({
  key,
  label,
  iconUrl: `https://static.enchor.us/instrument-${key}.png`,
});

const meta = {
  title: "Components/ChartTable",
  component: ChartTable,
  parameters: { layout: "padded" },
  args: { onDownload: () => {} },
} satisfies Meta<typeof ChartTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    rows: [
      {
        id: "c1",
        author: "Harmonix",
        instruments: [
          inst("guitar", "Guitar"),
          inst("drums", "Drums"),
          inst("vocals", "Vocals"),
        ],
        issues: [
          { code: "badSustainGap", count: 17, severity: "info" },
          { code: "missingValue", count: 2, severity: "warning" },
          { code: "invalidChart", count: 1, severity: "error" },
        ],
      },
      {
        id: "c2",
        author: "SomeCharter",
        instruments: [inst("guitar", "Guitar"), inst("bass", "Bass")],
        issues: [],
      },
    ],
  },
};
