import { Avatar } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DetailHeader } from "./DetailHeader";

const meta = {
  title: "Components/DetailHeader",
  component: DetailHeader,
  parameters: { layout: "padded" },
  args: { title: "Absolution", subtitle: "14 songs" },
} satisfies Meta<typeof DetailHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

const album = "https://picsum.photos/seed/album/300/300";

export const WithArt: Story = {
  args: { imageUrl: album },
};

export const ClickableArt: Story = {
  args: { imageUrl: album, onImageClick: () => {} },
};

export const WithArtistOverlay: Story = {
  args: {
    imageUrl: album,
    imageOverlay: (
      <Avatar
        src="https://picsum.photos/seed/artist/128/128"
        sx={{ width: 72, height: 72, border: 3, borderColor: "background.paper" }}
      />
    ),
  },
};

export const Collage: Story = {
  args: {
    imageUrl: null,
    imageTiles: [
      "https://picsum.photos/seed/1/150/150",
      "https://picsum.photos/seed/2/150/150",
      "https://picsum.photos/seed/3/150/150",
      "https://picsum.photos/seed/4/150/150",
    ],
  },
};

export const Loading: Story = {
  args: { loading: true },
};

export const NoArt: Story = {
  args: { imageUrl: null },
};
