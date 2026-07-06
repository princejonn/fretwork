import { Stack } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProviderButton } from "./ProviderButton";

const meta = {
  title: "Components/ProviderButton",
  component: ProviderButton,
  parameters: { layout: "centered" },
  args: { provider: "appleMusic", url: "https://music.apple.com/x" },
} satisfies Meta<typeof ProviderButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AppleMusic: Story = {};
export const Spotify: Story = {
  args: { provider: "spotify", url: "https://open.spotify.com/x" },
};
export const Tidal: Story = { args: { provider: "tidal", url: "https://tidal.com/x" } };

export const AllBrands: Story = {
  render: () => (
    <Stack
      direction="row"
      sx={{ flexWrap: "wrap", gap: 1, maxWidth: 520 }}
    >
      {[
        "appleMusic",
        "itunes",
        "spotify",
        "deezer",
        "tidal",
        "youtube",
        "napster",
        "soundcloud",
      ].map((provider) => (
        <ProviderButton
          key={provider}
          provider={provider}
          url="https://example.com"
        />
      ))}
    </Stack>
  ),
};
