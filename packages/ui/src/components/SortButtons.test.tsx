import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { SortButtons, type SortButtonsProps, type SortValue } from "./SortButtons";

const options = [
  { value: "songCount", label: "Songs" },
  { value: "name", label: "Name" },
  { value: "popularity", label: "Popularity" },
];

const renderIt = (value: SortValue[], onCycle = vi.fn()) =>
  render(
    <ThemeProvider theme={theme}>
      <SortButtons
        options={options}
        value={value}
        onCycle={onCycle}
      />
    </ThemeProvider>,
  );

const renderFull = (props: Partial<SortButtonsProps> & { value: SortValue[] }) =>
  render(
    <ThemeProvider theme={theme}>
      <SortButtons
        options={options}
        onCycle={vi.fn()}
        {...props}
      />
    </ThemeProvider>,
  );

describe("SortButtons", () => {
  it("marks active fields pressed and inactive ones not", () => {
    renderIt([{ field: "songCount", dir: "desc" }]);
    expect(screen.getByRole("button", { name: /Songs/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /Name/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("shows rank badges only when more than one field is active", () => {
    const { rerender } = renderIt([{ field: "songCount", dir: "desc" }]);
    expect(screen.getByRole("button", { name: "Songs" })).toBeInTheDocument(); // no rank

    rerender(
      <ThemeProvider theme={theme}>
        <SortButtons
          options={options}
          value={[
            { field: "popularity", dir: "desc" },
            { field: "songCount", dir: "asc" },
          ]}
          onCycle={vi.fn()}
        />
      </ThemeProvider>,
    );
    expect(screen.getByRole("button", { name: /Popularity/ })).toHaveTextContent("1");
    expect(screen.getByRole("button", { name: /Songs/ })).toHaveTextContent("2");
  });

  it("cycles a field on click", () => {
    const onCycle = vi.fn();
    renderIt([], onCycle);
    screen.getByRole("button", { name: "Name" }).click();
    expect(onCycle).toHaveBeenCalledWith("name");
  });

  it("renders the clear ✕ button (with a field sort active) and clears to relevance on click", () => {
    const onRelevance = vi.fn();
    renderFull({
      value: [{ field: "name", dir: "asc" }],
      relevanceLabel: "Relevance",
      onRelevance,
      clearLabel: "Clear sort",
    });
    const clear = screen.getByRole("button", { name: "Clear sort" });
    clear.click();
    expect(onRelevance).toHaveBeenCalledTimes(1);
  });

  // Below `md` the control collapses to a compact Select. MUI's useMediaQuery reads window.matchMedia
  // (absent in jsdom by default → the desktop tests above resolve to `false`); force it to match here.
  describe("compact (< md)", () => {
    const originalMatchMedia = window.matchMedia;

    beforeEach(() => {
      window.matchMedia = vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      });
    });

    afterEach(() => {
      window.matchMedia = originalMatchMedia;
    });

    it("renders a labelled combobox instead of the toggle group", () => {
      renderFull({
        value: [],
        onSelectSort: vi.fn(),
        sortLabel: "Sort",
      });
      expect(screen.getByRole("combobox", { name: "Sort" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Name" })).not.toBeInTheDocument();
    });

    it("selects a field × direction via the dropdown", async () => {
      const onSelectSort = vi.fn();
      renderFull({
        value: [],
        onSelectSort,
        sortLabel: "Sort",
        relevanceLabel: "Relevance",
        onRelevance: vi.fn(),
      });
      fireEvent.mouseDown(screen.getByRole("combobox", { name: "Sort" }));
      fireEvent.click(await screen.findByRole("option", { name: /Name ↑/ }));
      expect(onSelectSort).toHaveBeenCalledWith([{ field: "name", dir: "asc" }]);
    });

    it("selects relevance (empty sort) via the dropdown", async () => {
      const onSelectSort = vi.fn();
      renderFull({
        value: [{ field: "name", dir: "asc" }],
        onSelectSort,
        sortLabel: "Sort",
        relevanceLabel: "Relevance",
        onRelevance: vi.fn(),
      });
      fireEvent.mouseDown(screen.getByRole("combobox", { name: "Sort" }));
      fireEvent.click(await screen.findByRole("option", { name: "Relevance" }));
      expect(onSelectSort).toHaveBeenCalledWith([]);
    });
  });
});
