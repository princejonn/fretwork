import type { Meta, StoryObj } from "@storybook/react-vite";
import { SongCard } from "./SongCard";
import { SongGrid } from "./SongGrid";

// Eight cards so the auto-fill density (SONG_CARD_MIN_WIDTH) is visible — resize the canvas and the
// column count scales to fit. Cards are the horizontal SongCard used across every song list.
const CARDS = Array.from({ length: 8 }, (_, i) => ({
  key: i,
  title: `Song ${i + 1}`,
  subtitle: `Artist ${i + 1} · Album ${i + 1}`,
  imageUrl: `https://picsum.photos/seed/grid${i}/128`,
}));

const meta = {
  title: "Layout/SongGrid",
  component: SongGrid,
  parameters: { layout: "fullscreen" },
  // children come from `render`; satisfy the required prop for the meta type.
  args: { children: null },
  render: () => (
    <SongGrid>
      {CARDS.map((c) => (
        <SongCard
          key={c.key}
          title={c.title}
          subtitle={c.subtitle}
          imageUrl={c.imageUrl}
          playable
          playLabel="Play"
          pauseLabel="Pause"
        />
      ))}
    </SongGrid>
  ),
} satisfies Meta<typeof SongGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The shared song grid: auto-fill columns (~300px min), scaling to the container width. Resize to
 *  see it reflow. */
export const Default: Story = {};
