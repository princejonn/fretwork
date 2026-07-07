import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChartTable, type ChartTableRow } from "./ChartTable";
import type { HighlightKind } from "./InstrumentIcon";

const inst = (key: string, label: string, highlight?: HighlightKind) => ({
  key,
  label,
  iconUrl: `https://static.enchor.us/instrument-${key}.png`,
  highlight,
});

const rows: ChartTableRow[] = [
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
    authors: [{ name: "SomeCharter", highlight: "preferred" }, { name: "AnotherOne" }],
    instruments: [inst("guitar", "Guitar", "match"), inst("bass", "Bass")],
    issues: [],
  },
];

const meta = {
  title: "Components/ChartTable",
  component: ChartTable,
  parameters: { layout: "padded" },
  args: { rows },
} satisfies Meta<typeof ChartTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Electron: a Download button per chart (green on the pinned pick). */
export const Download: Story = { args: { onDownload: () => {} } };

/** Web + users (Phase 2): a Subscribe button in the action slot instead of Download. */
export const Subscribe: Story = { args: { onSubscribe: () => {} } };

/** Current public web: no download, no subscription yet → no action button at all. */
export const NoAction: Story = {};
