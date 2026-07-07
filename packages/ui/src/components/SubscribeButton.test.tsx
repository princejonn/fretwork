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
  it("renders a subscribe-labelled button and fires onClick", () => {
    const onClick = vi.fn();
    wrap({ onClick });
    const btn = screen.getByRole("button", { name: /subscribe/i });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("applies the success colour for the pinned/best pick", () => {
    wrap({ color: "success" });
    expect(screen.getByRole("button", { name: /subscribe/i }).className).toMatch(
      /colorSuccess/,
    );
  });
});
