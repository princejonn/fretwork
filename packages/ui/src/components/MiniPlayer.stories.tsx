import type { Meta, StoryObj } from "@storybook/react-vite";
import { MiniPlayer } from "./MiniPlayer";

const meta = {
  title: "Components/MiniPlayer",
  component: MiniPlayer,
  parameters: { layout: "fullscreen" },
  args: {
    title: "Through the Fire and Flames",
    subtitle: "DragonForce",
    imageUrl: "https://picsum.photos/seed/mini/96",
    playLabel: "Play",
    pauseLabel: "Pause",
    closeLabel: "Close",
    onToggle: () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof MiniPlayer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playing: Story = { args: { playState: "playing", progress: 40 } };
export const Paused: Story = { args: { playState: "idle" } };
export const Loading: Story = { args: { playState: "loading" } };
