import type { Meta, StoryObj } from "@storybook/react-vite";
import { DownloadPreferences } from "./DownloadPreferences";

const meta = {
  title: "Settings/DownloadPreferences",
  component: DownloadPreferences,
  args: { onChange: () => {} },
} satisfies Meta<typeof DownloadPreferences>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Defaults — lyrics injection off (it rewrites the chart's notes file). */
export const Default: Story = {
  args: {
    value: {
      downloadVideos: true,
      downloadLyrics: false,
      lyricsOffsetMs: 0,
      chartFolderName: "{artist} - {name} ({charter})",
    },
  },
};

/** Lyrics injection is PARKED, so its controls are hidden unless `lyricsEnabled` is passed. */
export const LyricsEnabled: Story = {
  args: {
    lyricsEnabled: true,
    value: {
      downloadVideos: true,
      downloadLyrics: true,
      lyricsOffsetMs: 3000,
      chartFolderName: "{artist} - {name} ({charter})",
    },
  },
};
