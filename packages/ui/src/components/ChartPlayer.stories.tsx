import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChartPlayer } from "./ChartPlayer";

// Loads a real chart from enchor's CDN (CORS allows it): "Through the Fire and Flames" — DragonForce.
// Modal is the large ~70% view; Mini is the bottom-right corner. In the app the two morph into each
// other with playback intact; here each mode is its own story.
const meta = {
  title: "Components/ChartPlayer",
  component: ChartPlayer,
  parameters: { layout: "fullscreen" },
  args: {
    sngUrl: "https://files.enchor.us/08c69f283564cd84758b76498c953485.sng",
    instrument: "guitar",
    difficulty: "expert",
    title: "Through the Fire and Flames",
    subtitle: "DragonForce",
    mode: "modal",
    onToggleMode: () => {},
    onClose: () => {},
    onBackdropClick: () => {},
    expandLabel: "Expand",
    collapseLabel: "Pop down",
    closeLabel: "Close",
    errorLabel: "Preview failed to load",
  },
} satisfies Meta<typeof ChartPlayer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Large centred modal (~70% of the screen) with a dimmed backdrop. */
export const Modal: Story = {};

/** Popped down to the bottom-right corner — roughly the MiniPlayer's width. */
export const Mini: Story = { args: { mode: "mini" } };

/** While the chart id resolves (before the `.sng` is known) — a spinner in the modal. */
export const Loading: Story = {
  args: { sngUrl: undefined, instrument: undefined, difficulty: undefined },
};
