import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { SectionPager } from "./SectionPager";

const renderPager = (props: Partial<Parameters<typeof SectionPager>[0]> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <SectionPager
        page={2}
        totalPages={4}
        onChange={vi.fn()}
        {...props}
      />
    </ThemeProvider>,
  );

describe("SectionPager", () => {
  it("renders nothing for a single page", () => {
    const { container } = renderPager({ totalPages: 1 });
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the current position", () => {
    renderPager();
    expect(screen.getByText("2 / 4")).toBeInTheDocument();
  });

  it("steps forward and back", () => {
    const onChange = vi.fn();
    renderPager({ onChange });
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(onChange).toHaveBeenCalledWith(3);
    fireEvent.click(screen.getByRole("button", { name: /previous/i }));
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it("disables prev on the first page and next on the last", () => {
    const { rerender } = renderPager({ page: 1 });
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();
    rerender(
      <ThemeProvider theme={theme}>
        <SectionPager
          page={4}
          totalPages={4}
          onChange={vi.fn()}
        />
      </ThemeProvider>,
    );
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });
});
