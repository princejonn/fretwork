import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { theme } from "../theme/theme";
import { InstrumentDetailTable, type InstrumentDetail } from "./InstrumentDetailTable";

const wrap = (instruments: InstrumentDetail[]) =>
  render(
    <ThemeProvider theme={theme}>
      <InstrumentDetailTable instruments={instruments} />
    </ThemeProvider>,
  );

describe("InstrumentDetailTable", () => {
  it("renders a row per instrument with its label, difficulty tiers, and intensity", () => {
    wrap([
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
    ]);
    expect(screen.getByText("Guitar")).toBeInTheDocument();
    expect(screen.getByText("Drums")).toBeInTheDocument();
    expect(screen.getByText("HX")).toBeInTheDocument(); // guitar's tiers
    expect(screen.getByText("X")).toBeInTheDocument(); // drums' tiers
    expect(screen.getByText("?")).toBeInTheDocument(); // drums' unknown intensity
  });
});
