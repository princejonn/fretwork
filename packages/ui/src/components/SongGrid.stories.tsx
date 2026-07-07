import type { Meta, StoryObj } from "@storybook/react-vite";
import { SongCard } from "./SongCard";
import { SongGrid } from "./SongGrid";

// Eight cards so the responsive 1 / 2 / 3 column density (SONG_CARD_COLUMNS) is visible — resize the
// canvas to see the breakpoints. Cards are the horizontal SongCard used across every song list.
const CARDS = Array.from({ length: 8 }, (_, i) => ({
  key: i,
  title: `Song ${i + 1}`,
  subtitle: `Artist ${i + 1} · Album ${i + 1}`,
  imageUrl: `https://picsum.photos/seed/grid${i}/128`,
}));

const meta = {
  title: "Components/SongGrid",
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

/** The shared song grid: 1 column on mobile, 2 from `md`, 3 from `lg`. Resize to see it reflow. */
export const Default: Story = {};
