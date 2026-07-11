import type { Meta, StoryObj } from "@storybook/react-vite";
import { DownloadPreferences } from "./DownloadPreferences";

const meta = {
  title: "Settings/DownloadPreferences",
  component: DownloadPreferences,
  args: { onChange: () => {} },
} satisfies Meta<typeof DownloadPreferences>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Chart folder — the naming template is shown. */
export const Folder: Story = {
  args: {
    value: {
      downloadVideos: true,
      isSng: false,
      chartFolderName: "{artist} - {name} ({charter})",
    },
  },
};

/** Single .sng file — the folder-naming field is hidden (a .sng needs no folder name). */
export const Sng: Story = {
  args: {
    value: {
      downloadVideos: true,
      isSng: true,
      chartFolderName: "{artist} - {name} ({charter})",
    },
  },
};
