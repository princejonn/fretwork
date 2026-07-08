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
  it("renders a green download-labelled button and fires onClick", () => {
    const onClick = vi.fn();
    wrap({ onClick });
    const btn = screen.getByRole("button", { name: /download/i });
    // download is always the family's green (one colour per action)
    expect(btn.className).toMatch(/colorSuccess/);
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
