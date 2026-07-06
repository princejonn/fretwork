import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { PlayButton } from "./PlayButton";

const renderBtn = (props: Parameters<typeof PlayButton>[0]) =>
  render(
    <ThemeProvider theme={theme}>
      <PlayButton {...props} />
    </ThemeProvider>,
  );

describe("PlayButton", () => {
  it("shows a play control and no ring when idle", () => {
    renderBtn({ state: "idle", onToggle: () => undefined, label: "Play" });
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("shows a spinner ring while loading", () => {
    renderBtn({ state: "loading", onToggle: () => undefined, label: "Play" });
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("shows a determinate progress ring while playing", () => {
    renderBtn({
      state: "playing",
      progress: 40,
      onToggle: () => undefined,
      label: "Pause",
    });
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40");
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("fires onToggle when clicked", () => {
    const onToggle = vi.fn();
    renderBtn({ state: "idle", onToggle, label: "Play" });
    screen.getByRole("button", { name: "Play" }).click();
    expect(onToggle).toHaveBeenCalledOnce();
  });
});
