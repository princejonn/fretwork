import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { MiniPlayer, type MiniPlayerProps } from "./MiniPlayer";

const wrap = (props: Partial<MiniPlayerProps> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <MiniPlayer
        title="Song"
        subtitle="Artist"
        imageUrl="a.png"
        provider="deezer"
        playState="playing"
        onToggle={vi.fn()}
        onClose={vi.fn()}
        pauseLabel="Pause"
        closeLabel="Close"
        {...props}
      />
    </ThemeProvider>,
  );

describe("MiniPlayer", () => {
  it("shows the current track", () => {
    wrap();
    expect(screen.getByText("Song")).toBeInTheDocument();
    expect(screen.getByText("Artist")).toBeInTheDocument();
  });

  it("toggles play/pause", () => {
    const onToggle = vi.fn();
    wrap({ onToggle });
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("dismisses via close", () => {
    const onClose = vi.fn();
    wrap({ onClose });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
