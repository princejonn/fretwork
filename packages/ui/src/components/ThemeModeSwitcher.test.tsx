import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { ThemeModeSwitcher, type ThemeMode } from "./ThemeModeSwitcher";

const wrap = (mode: ThemeMode, onChange = vi.fn()) =>
  render(
    <ThemeProvider theme={theme}>
      <ThemeModeSwitcher
        mode={mode}
        onChange={onChange}
      />
    </ThemeProvider>,
  );

describe("ThemeModeSwitcher", () => {
  it("shows the active mode on the trigger", () => {
    wrap("dark");
    expect(screen.getByRole("button", { name: /dark/i })).toBeInTheDocument();
  });

  it("emits the chosen mode from the menu", () => {
    const onChange = vi.fn();
    wrap("system", onChange);
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("menuitem", { name: /light/i }));
    expect(onChange).toHaveBeenCalledWith("light");
  });
});
