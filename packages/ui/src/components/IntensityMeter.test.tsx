import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { theme } from "../theme/theme";
import { IntensityMeter } from "./IntensityMeter";

const wrap = (value: number | null, max?: number, label?: string) =>
  render(
    <ThemeProvider theme={theme}>
      <IntensityMeter
        value={value}
        max={max}
        label={label}
      />
    </ThemeProvider>,
  );

describe("IntensityMeter", () => {
  it("renders `max` pips for a numeric value", () => {
    const { container } = wrap(4, 6);
    // 6 pips (Boxes) inside the meter; the "?" fallback is absent
    expect(container.querySelectorAll(".MuiBox-root").length).toBeGreaterThanOrEqual(6);
    expect(screen.queryByText("?")).not.toBeInTheDocument();
  });

  it("shows a `?` when the intensity is unknown", () => {
    wrap(null);
    expect(screen.getByText("?")).toBeInTheDocument();
  });

  it("exposes the label as its accessible name", () => {
    wrap(3, 6, "Intensity 3 / 6");
    expect(screen.getByLabelText("Intensity 3 / 6")).toBeInTheDocument();
  });
});
