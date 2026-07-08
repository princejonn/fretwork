import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { SubscribeButton, type SubscribeButtonProps } from "./SubscribeButton";

const wrap = (props: Partial<SubscribeButtonProps> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <SubscribeButton
        onClick={props.onClick ?? vi.fn()}
        {...props}
      />
    </ThemeProvider>,
  );

describe("SubscribeButton", () => {
  it("renders an amber subscribe-labelled button and fires onClick", () => {
    const onClick = vi.fn();
    wrap({ onClick });
    const btn = screen.getByRole("button", { name: /subscribe/i });
    // subscribe is always the family's amber (one colour per action)
    expect(btn.className).toMatch(/colorWarning/);
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
