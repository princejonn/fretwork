import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { SearchLayout, type SearchLayoutProps } from "./SearchLayout";

const renderLayout = (props: Partial<SearchLayoutProps> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <SearchLayout {...props}>{props.children ?? <div>results</div>}</SearchLayout>
    </ThemeProvider>,
  );

describe("SearchLayout", () => {
  it("renders the heading when a title is given", () => {
    renderLayout({ title: "Artists" });
    expect(screen.getByRole("heading", { name: "Artists" })).toBeInTheDocument();
  });

  it("omits the heading when no title", () => {
    renderLayout();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  it("renders the hero search only when onSearchChange is provided", () => {
    const { unmount } = renderLayout({
      onSearchChange: vi.fn(),
      searchPlaceholder: "Search artists…",
    });
    expect(screen.getByPlaceholderText("Search artists…")).toBeInTheDocument();
    unmount();

    renderLayout();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("renders every optional slot passed", () => {
    renderLayout({
      filters: <div>filters-slot</div>,
      sort: <div>sort-slot</div>,
      sortAction: <div>action-slot</div>,
      letterBar: <div>letter-slot</div>,
      children: <div>children-slot</div>,
      footer: <div>footer-slot</div>,
    });
    for (const text of [
      "filters-slot",
      "sort-slot",
      "action-slot",
      "letter-slot",
      "children-slot",
      "footer-slot",
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });
});
