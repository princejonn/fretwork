import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { DownloadButton, type DownloadButtonProps } from "./DownloadButton";

const wrap = (props: Partial<DownloadButtonProps> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <DownloadButton
        onClick={props.onClick ?? vi.fn()}
        {...props}
      />
    </ThemeProvider>,
  );

describe("DownloadButton", () => {
  it("renders a download-labelled button and fires onClick", () => {
    const onClick = vi.fn();
    wrap({ onClick });
    const btn = screen.getByRole("button", { name: /download/i });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("applies the success colour for the pinned/best pick", () => {
    wrap({ color: "success" });
    expect(screen.getByRole("button", { name: /download/i }).className).toMatch(
      /colorSuccess/,
    );
  });
});
