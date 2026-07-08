import type { Meta, StoryObj } from "@storybook/react-vite";
import { SongActions } from "./SongActions";

// The song-detail header action row. Each button is a member of the chunky solid family, one colour
// per action: Preview (primary) · View (blue) · Remind (secondary) · Download (green) / Subscribe (amber).
const meta = {
  title: "Actions/SongActions",
  component: SongActions,
  parameters: { layout: "padded" },
  args: {
    onPreview: () => {},
    onView: () => {},
    onRemind: () => {},
  },
} satisfies Meta<typeof SongActions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Current public web: Preview · View · Remind. */
export const Web: Story = {};

/** Playing: the preview shows Pause. */
export const Playing: Story = { args: { previewActive: true } };

/** Electron: Preview · View · Remind · Download. */
export const WithDownload: Story = { args: { onDownload: () => {} } };

/** Phase 2 (users): Preview · View · Remind · Subscribe. */
export const WithSubscribe: Story = { args: { onSubscribe: () => {} } };
