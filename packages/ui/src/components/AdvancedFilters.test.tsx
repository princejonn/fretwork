import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { theme } from "../theme/theme";
import { AdvancedFilters } from "./AdvancedFilters";

const renderPanel = (props: Partial<Parameters<typeof AdvancedFilters>[0]> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <AdvancedFilters {...props}>
        <div>filter body</div>
      </AdvancedFilters>
    </ThemeProvider>,
  );

describe("AdvancedFilters", () => {
  it("renders the translated 'Advanced' header, collapsed by default", () => {
    renderPanel();
    expect(screen.getByRole("button", { name: /advanced/i })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("toggles open on click", () => {
    renderPanel();
    const toggle = screen.getByRole("button", { name: /advanced/i });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("opens expanded when defaultOpen is set (deep-linked facets)", () => {
    renderPanel({ defaultOpen: true });
    expect(screen.getByRole("button", { name: /advanced/i })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("accepts a custom header label", () => {
    renderPanel({ label: "More filters" });
    expect(screen.getByRole("button", { name: /more filters/i })).toBeInTheDocument();
  });
});
