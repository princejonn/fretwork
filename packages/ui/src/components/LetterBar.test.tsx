import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { LetterBar } from "./LetterBar";

const mockMatchMedia = (matches: boolean) => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
};

const renderBar = (props: Partial<Parameters<typeof LetterBar>[0]> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <LetterBar
        value={props.value ?? null}
        onChange={props.onChange ?? vi.fn()}
      />
    </ThemeProvider>,
  );

afterEach(() => vi.restoreAllMocks());

describe("LetterBar", () => {
  it("renders the vertical rail when it fits and reports the tapped letter", () => {
    mockMatchMedia(true);
    const onChange = vi.fn();
    renderBar({ onChange });
    screen.getByRole("button", { name: "B" }).click();
    expect(onChange).toHaveBeenCalledWith("B");
  });

  it("clears when the active letter is tapped again", () => {
    mockMatchMedia(true);
    const onChange = vi.fn();
    renderBar({ value: "B", onChange });
    screen.getByRole("button", { name: "B" }).click();
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("collapses to a dropdown when the rail doesn't fit", () => {
    mockMatchMedia(false);
    renderBar();
    // No per-letter buttons — a single combobox instead.
    expect(screen.queryByRole("button", { name: "B" })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });
});
