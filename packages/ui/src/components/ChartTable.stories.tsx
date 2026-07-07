import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChartTable } from "./ChartTable";
import type { HighlightKind } from "./InstrumentIcon";

const inst = (key: string, label: string, highlight?: HighlightKind) => ({
  key,
  label,
  iconUrl: `https://static.enchor.us/instrument-${key}.png`,
  highlight,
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
        highlighted: true, // the pinned chart: the auto-download pick under the user's settings
        source: "Rock Band 3",
        authors: [{ name: "Harmonix", highlight: "match" }],
        instruments: [
          inst("guitar", "Guitar", "match"),
          inst("drums", "Drums", "match"),
          inst("vocals", "Vocals", "preferred"),
        ],
        issues: [
          { code: "badSustainGap", count: 17, severity: "info" },
          { code: "missingValue", count: 2, severity: "warning" },
          { code: "invalidChart", count: 1, severity: "error" },
        ],
      },
      {
        id: "c2",
        source: "Clone Hero Community",
        authors: [
          { name: "SomeCharter", highlight: "preferred" },
          { name: "AnotherOne" },
        ],
        instruments: [inst("guitar", "Guitar", "match"), inst("bass", "Bass")],
        issues: [],
      },
    ],
  },
};
