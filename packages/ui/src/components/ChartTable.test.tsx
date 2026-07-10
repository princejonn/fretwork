import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { ChartTable, type ChartTableRow } from "./ChartTable";

/** Force MUI's `useMediaQuery` to report a phone width (the `down("sm")` query matches). */
const forcePhoneWidth = () =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: true,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

const row = (over: Partial<ChartTableRow> = {}): ChartTableRow => ({
  id: "c1",
  authors: [{ name: "Harmonix" }],
  instruments: [{ key: "guitar", label: "Guitar", iconUrl: "g.png" }],
  issues: [],
  ...over,
});

const wrap = (rows: ChartTableRow[], onDownload = vi.fn()) =>
  render(
    <ThemeProvider theme={theme}>
      <ChartTable
        rows={rows}
        onDownload={onDownload}
      />
    </ThemeProvider>,
  );

describe("ChartTable", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("renders the instrument icons + author, and nothing in the issues cell when clean", () => {
    const { container } = wrap([row()]);
    expect(screen.getByText("Harmonix")).toBeInTheDocument();
    expect(container.querySelectorAll("img")).toHaveLength(1);
    // clean chart → no severity badges, no em-dash
    expect(screen.queryByText("—")).not.toBeInTheDocument();
  });

  it("rings required (green) and merely-wanted (purple) instruments distinctly", () => {
    const { container } = wrap([
      row({
        instruments: [
          { key: "guitar", label: "Guitar", iconUrl: "g.png", highlight: "match" },
          { key: "bass", label: "Bass", iconUrl: "b.png", highlight: "preferred" },
          { key: "drums", label: "Drums", iconUrl: "d.png" },
        ],
      }),
    ]);
    expect(container.querySelector('[data-highlighted="match"]')).toBeInTheDocument();
    expect(container.querySelector('[data-highlighted="preferred"]')).toBeInTheDocument();
    expect(container.querySelectorAll("[data-highlighted]")).toHaveLength(2);
  });

  it("marks the stand-out chart's row so it reads as pinned", () => {
    const { container } = wrap([row({ highlighted: true })]);
    expect(container.querySelector("tr[data-highlighted]")).toBeInTheDocument();
  });

  it("shows the chart's source (pack/game) under the author", () => {
    wrap([row({ source: "Rock Band 3" })]);
    expect(screen.getByText("Rock Band 3")).toBeInTheDocument();
  });

  it("shows a per-severity count and opens a per-code breakdown on click", () => {
    wrap([
      row({
        issues: [
          { code: "badSustainGap", count: 17, severity: "info" },
          { code: "invalidChart", count: 1, severity: "error" },
        ],
      }),
    ]);
    // error (folder) badge shows 1, info (note) badge shows 17
    expect(screen.getByText("17")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    fireEvent.click(screen.getByText("17"));
    // popover lists each code, i18n-translated to its human label (issue.<code>)
    expect(screen.getByText("Sustain gap")).toBeInTheDocument();
    expect(screen.getByText("Invalid chart")).toBeInTheDocument();
  });

  it("shows the aggregate difficulty badge (left of the problems cell) when set", () => {
    wrap([row({ difficulties: ["hard", "expert"] })]);
    expect(screen.getByText("HX")).toBeInTheDocument();
  });

  it("has no difficulty badge when difficulties are absent (no required instrument to calculate)", () => {
    wrap([row({ difficulties: [] })]);
    expect(screen.queryByText(/^[EMHX]+$/)).not.toBeInTheDocument();
  });

  it("opens a per-instrument difficulty + intensity popover from the instruments cell", () => {
    wrap([
      row({
        instruments: [
          {
            key: "guitar",
            label: "Guitar",
            iconUrl: "g.png",
            difficulties: ["hard", "expert"],
            rating: 5,
          },
          {
            key: "drums",
            label: "Drums",
            iconUrl: "d.png",
            difficulties: ["expert"],
            rating: null,
          },
        ],
      }),
    ]);
    // labels live only in the popover (the row shows icons)
    expect(screen.queryByText("Guitar")).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Instrument difficulty and intensity" }),
    );
    expect(screen.getByText("Guitar")).toBeInTheDocument();
    expect(screen.getByText("Drums")).toBeInTheDocument();
    expect(screen.getByText("HX")).toBeInTheDocument(); // guitar's per-instrument tiers
  });

  it("fires onDownload with the chart id", () => {
    const onDownload = vi.fn();
    wrap([row({ id: "c9" })], onDownload);
    fireEvent.click(screen.getByRole("button", { name: /download/i }));
    expect(onDownload).toHaveBeenCalledWith("c9");
  });

  it("fires onWatch with the chart id from the row-level Watch button", () => {
    const onWatch = vi.fn();
    render(
      <ThemeProvider theme={theme}>
        <ChartTable
          rows={[row({ id: "c7" })]}
          onWatch={onWatch}
          watchLabel="Watch"
        />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Watch" }));
    expect(onWatch).toHaveBeenCalledWith("c7"); // no target → settings-picked default
  });

  it("fires onWatch with a specific instrument from the popover's per-instrument view button", () => {
    const onWatch = vi.fn();
    render(
      <ThemeProvider theme={theme}>
        <ChartTable
          rows={[
            row({
              id: "c7",
              instruments: [
                { key: "drums", label: "Drums", iconUrl: "d.png" },
                { key: "vocals", label: "Vocals", iconUrl: "v.png" }, // no highway → no view button
              ],
            }),
          ]}
          onWatch={onWatch}
          viewLabel="View"
        />
      </ThemeProvider>,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Instrument difficulty and intensity" }),
    );
    // one view button (drums); vocals is excluded
    const viewButtons = screen.getAllByRole("button", { name: "View" });
    expect(viewButtons).toHaveLength(1);
    fireEvent.click(viewButtons[0]);
    expect(onWatch).toHaveBeenCalledWith("c7", { instrument: "drums" });
  });

  it("renders a stacked card layout (no table) on phone-width screens", () => {
    forcePhoneWidth();
    const onDownload = vi.fn();
    const { container } = wrap(
      [row({ id: "c9", source: "Rock Band 3", difficulties: ["expert"] })],
      onDownload,
    );
    // the five-column table is dropped for stacked cards, but the same content + action remain
    expect(container.querySelector("table")).not.toBeInTheDocument();
    expect(screen.getByText("Harmonix")).toBeInTheDocument();
    expect(screen.getByText("Rock Band 3")).toBeInTheDocument();
    expect(screen.getByText("X")).toBeInTheDocument(); // difficulty badge
    fireEvent.click(screen.getByRole("button", { name: /download/i }));
    expect(onDownload).toHaveBeenCalledWith("c9");
  });

  it("keeps the pinned accent on the card layout", () => {
    forcePhoneWidth();
    const { container } = wrap([row({ highlighted: true })]);
    expect(container.querySelector("table")).not.toBeInTheDocument();
    expect(container.querySelector('[data-highlighted="true"]')).toBeInTheDocument();
  });

  it("renders no hidden-charts bar when there are none", () => {
    wrap([row()]);
    expect(
      screen.queryByRole("button", { name: /hidden chart/i }),
    ).not.toBeInTheDocument();
  });

  it("shows a collapsible 'N hidden charts' bar and toggles it", () => {
    render(
      <ThemeProvider theme={theme}>
        <ChartTable
          rows={[row({ id: "vis" })]}
          hidden={[row({ id: "hid", authors: [{ name: "Hidden Charter" }] })]}
        />
      </ThemeProvider>,
    );
    const bar = screen.getByRole("button", { name: /hidden chart/i });
    expect(bar).toHaveAttribute("aria-expanded", "false");
    // collapsed (unmountOnExit) → the hidden chart is genuinely NOT rendered yet…
    expect(screen.queryByText("Hidden Charter")).not.toBeInTheDocument();
    fireEvent.click(bar);
    // …and appears only after expanding.
    expect(bar).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Hidden Charter")).toBeInTheDocument();
  });
});
