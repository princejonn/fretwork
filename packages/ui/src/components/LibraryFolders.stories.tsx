import type { Meta, StoryObj } from "@storybook/react-vite";
import { LibraryFolders } from "./LibraryFolders";

const meta = {
  title: "Settings/LibraryFolders",
  component: LibraryFolders,
  args: { onAdd: () => {}, onRemove: () => {}, onSetDefault: () => {} },
} satisfies Meta<typeof LibraryFolders>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No folders yet — the empty hint + add button. */
export const Empty: Story = { args: { folders: [] } };

/** A couple of folders; the first is the default download target. */
export const WithFolders: Story = {
  args: {
    folders: [
      { path: "/Users/jonn/Clone Hero/Songs", isDefault: true },
      { path: "/Volumes/External/CH Extras", isDefault: false },
    ],
  },
};
