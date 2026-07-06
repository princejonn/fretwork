import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { PaginationBar } from "./PaginationBar";

const renderBar = (props: Partial<Parameters<typeof PaginationBar>[0]> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <PaginationBar
        page={2}
        totalPages={5}
        onChange={vi.fn()}
        {...props}
      />
    </ThemeProvider>,
  );

describe("PaginationBar", () => {
  it("renders nothing for a single page", () => {
    const { container } = renderBar({ totalPages: 1 });
    expect(container).toBeEmptyDOMElement();
  });

  it("marks the current page and reports a page change", () => {
    const onChange = vi.fn();
    renderBar({ onChange });
    expect(screen.getByRole("button", { name: /page 2/i })).toHaveAttribute(
      "aria-current",
      "page",
    );
    screen.getByRole("button", { name: /go to page 3/i }).click();
    expect(onChange).toHaveBeenCalledWith(3);
  });
});
