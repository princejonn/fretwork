import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { ChartTable, type ChartTableRow } from "./ChartTable";

const row = (over: Partial<ChartTableRow> = {}): ChartTableRow => ({
  id: "c1",
  author: "Harmonix",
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
  it("renders the instrument icons + author, and nothing in the issues cell when clean", () => {
    const { container } = wrap([row()]);
    expect(screen.getByText("Harmonix")).toBeInTheDocument();
    expect(container.querySelectorAll("img")).toHaveLength(1);
    // clean chart → no severity badges, no em-dash
    expect(screen.queryByText("—")).not.toBeInTheDocument();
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
    // popover lists each code (i18n falls back to the raw code in tests)
    expect(screen.getByText("badSustainGap")).toBeInTheDocument();
    expect(screen.getByText("invalidChart")).toBeInTheDocument();
  });

  it("fires onDownload with the chart id", () => {
    const onDownload = vi.fn();
    wrap([row({ id: "c9" })], onDownload);
    fireEvent.click(screen.getByRole("button", { name: /download/i }));
    expect(onDownload).toHaveBeenCalledWith("c9");
  });
});
