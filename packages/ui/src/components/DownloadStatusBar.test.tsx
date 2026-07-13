import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { DownloadStatusBar, type DownloadStatusBarProps } from "./DownloadStatusBar";

const wrap = (props: Partial<DownloadStatusBarProps> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <DownloadStatusBar
        active={props.active ?? 0}
        failed={props.failed ?? 0}
        done={props.done ?? 0}
        onOpen={props.onOpen ?? vi.fn()}
        onClose={props.onClose ?? vi.fn()}
      />
    </ThemeProvider>,
  );

describe("DownloadStatusBar", () => {
  it("shows the in-progress total with a progress bar while active", () => {
    wrap({ active: 6 });
    expect(screen.getByText(/downloading 6 charts/i)).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("shows a done count (no progress bar) when everything's finished", () => {
    wrap({ done: 2 });
    expect(screen.getByText(/2 downloaded/i)).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("opens the Downloads page on a body click", () => {
    const onOpen = vi.fn();
    wrap({ done: 1, onOpen });
    fireEvent.click(screen.getByText(/1 downloaded/i));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("dismisses via the ✕ without opening the Downloads page", () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();
    wrap({ done: 1, onOpen, onClose });
    fireEvent.click(screen.getByRole("button", { name: /dismiss/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });
});
