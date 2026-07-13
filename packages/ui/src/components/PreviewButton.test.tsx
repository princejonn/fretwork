import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { PreviewButton, type PreviewButtonProps } from "./PreviewButton";

const wrap = (props: Partial<PreviewButtonProps> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <PreviewButton
        onClick={props.onClick ?? vi.fn()}
        {...props}
      />
    </ThemeProvider>,
  );

describe("PreviewButton", () => {
  it("shows Preview and fires onClick when idle", () => {
    const onClick = vi.fn();
    wrap({ onClick });
    const btn = screen.getByRole("button", { name: /preview/i });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("shows Pause while active", () => {
    wrap({ active: true });
    expect(screen.getByRole("button", { name: /pause/i })).toBeInTheDocument();
  });

  it("is disabled while loading", () => {
    wrap({ loading: true });
    expect(screen.getByRole("button")).toBeDisabled();
  });
});
