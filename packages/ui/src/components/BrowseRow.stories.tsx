import type { Meta, StoryObj } from "@storybook/react-vite";
import { BrowseRow } from "./BrowseRow";
import { MediaCard } from "./MediaCard";

const cards = Array.from({ length: 6 }, (_, i) => (
  <MediaCard
    key={i}
    title={`Artist ${i + 1}`}
    subtitle={`${(i + 1) * 17} songs`}
    imageUrl={i % 3 === 2 ? null : `https://picsum.photos/seed/row${i}/300/300`}
  />
));

const meta = {
  title: "Components/BrowseRow",
  component: BrowseRow,
  args: { title: "Popular artists" },
} satisfies Meta<typeof BrowseRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loaded: Story = { args: { children: cards } };

export const Loading: Story = { args: { loading: true } };

export const ErrorState: Story = {
  args: { error: true, errorText: "Couldn’t load artists." },
};

export const Empty: Story = { args: { emptyText: "No artists yet." } };
