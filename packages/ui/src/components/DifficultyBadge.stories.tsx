import type { Meta, StoryObj } from "@storybook/react-vite";
import { DifficultyBadge } from "./DifficultyBadge";

const meta = {
  title: "Components/DifficultyBadge",
  component: DifficultyBadge,
  args: {
    difficulties: ["easy", "medium", "hard", "expert"],
    label: "Difficulties: Easy, Medium, Hard, Expert",
  },
} satisfies Meta<typeof DifficultyBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

/** All four tiers charted → "EMHX". */
export const AllTiers: Story = {};
/** Hard + Expert only → "HX". */
export const HardExpert: Story = {
  args: { difficulties: ["hard", "expert"], label: "Difficulties: Hard, Expert" },
};
/** Expert only → "X". */
export const ExpertOnly: Story = {
  args: { difficulties: ["expert"], label: "Difficulties: Expert" },
};
/** Given out of order — still renders canonical easy→expert. */
export const Unordered: Story = {
  args: {
    difficulties: ["expert", "easy", "hard"],
    label: "Difficulties: Easy, Hard, Expert",
  },
};
