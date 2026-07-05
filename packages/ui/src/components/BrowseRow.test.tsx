import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { theme } from "../theme/theme";
import { BrowseRow } from "./BrowseRow";

const renderRow = (props: Parameters<typeof BrowseRow>[0]) =>
  render(
    <ThemeProvider theme={theme}>
      <BrowseRow {...props} />
    </ThemeProvider>,
  );

describe("BrowseRow", () => {
  it("always shows the title", () => {
    renderRow({ title: "Genres" });
    expect(screen.getByText("Genres")).toBeInTheDocument();
  });

  it("shows skeletons (not children/error) while loading", () => {
    const { container } = renderRow({
      title: "Genres",
      loading: true,
      skeletonCount: 4,
      children: <div data-testid="card" />,
    });
    expect(container.querySelectorAll(".MuiSkeleton-root").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("card")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an error alert (not children) on error", () => {
    renderRow({
      title: "Genres",
      error: true,
      errorText: "Couldn’t load genres.",
      children: <div data-testid="card" />,
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t load genres.");
    expect(screen.queryByTestId("card")).not.toBeInTheDocument();
  });

  it("shows the empty text when loaded with no children", () => {
    renderRow({ title: "Genres", emptyText: "No genres." });
    expect(screen.getByText("No genres.")).toBeInTheDocument();
  });

  it("renders the children when loaded", () => {
    renderRow({ title: "Genres", children: <div data-testid="card">Metal</div> });
    expect(screen.getByTestId("card")).toBeInTheDocument();
  });
});
