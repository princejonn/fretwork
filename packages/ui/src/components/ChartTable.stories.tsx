import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChartTable, type ChartTableRow } from "./ChartTable";
import type { HighlightKind } from "./InstrumentIcon";

const inst = (
  key: string,
  label: string,
  highlight: HighlightKind | undefined,
  difficulties: string[],
  rating: number | null,
) => ({
  key,
  label,
  iconUrl: `https://static.enchor.us/instrument-${key}.png`,
  highlight,
  difficulties,
  rating,
});

const ALL = ["easy", "medium", "hard", "expert"];

const rows: ChartTableRow[] = [
  {
    id: "c1",
    highlighted: true, // the pinned chart: the auto-download pick under the user's settings
    source: "Rock Band 3",
    authors: [{ name: "Harmonix", highlight: "match" }],
    instruments: [
      inst("guitar", "Guitar", "match", ALL, 6),
      inst("drums", "Drums", "match", ["hard", "expert"], 5),
      inst("vocals", "Vocals", "preferred", ALL, null),
    ],
    // aggregate badge (shown because the user has a required instrument to calculate against)
    difficulties: ALL,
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
    instruments: [
      inst("guitar", "Guitar", "match", ["expert"], 4),
      inst("bass", "Bass", undefined, ["hard", "expert"], 3),
    ],
    difficulties: ["expert"],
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

/** Phone width: the five-column table can't fit, so each chart renders as a stacked card (icons wrap,
 *  fields stack, difficulty + problems on a footer row). Pinned keeps its green accent. */
export const Mobile: Story = {
  args: { onDownload: () => {} },
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
