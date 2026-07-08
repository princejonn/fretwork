import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActionButton } from "./ActionButton";

// The base of the song-action button family — big, chunky, solid, one colour per action. The
// Preview/View/Download/Subscribe buttons are thin wrappers over this.
const meta = {
  title: "Components/ActionButton",
  component: ActionButton,
  parameters: { layout: "centered" },
  args: {
    icon: <PlayArrowIcon />,
    label: "Action",
    color: "primary",
    onClick: () => {},
  },
} satisfies Meta<typeof ActionButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Large: Story = {};
export const Small: Story = { args: { size: "small" } };
export const Loading: Story = { args: { loading: true } };
export const Disabled: Story = { args: { disabled: true } };
