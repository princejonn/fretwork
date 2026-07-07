import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { theme } from "../theme/theme";
import { DifficultyBadge } from "./DifficultyBadge";

const wrap = (difficulties: string[], label?: string) =>
  render(
    <ThemeProvider theme={theme}>
      <DifficultyBadge
        difficulties={difficulties}
        label={label}
      />
    </ThemeProvider>,
  );

describe("DifficultyBadge", () => {
  it("renders present tiers as glyphs in canonical order", () => {
    wrap(["expert", "easy", "hard"]); // out of order
    expect(screen.getByText("EHX")).toBeInTheDocument();
  });

  it("renders EMHX for all four tiers", () => {
    wrap(["easy", "medium", "hard", "expert"]);
    expect(screen.getByText("EMHX")).toBeInTheDocument();
  });

  it("renders X for expert-only", () => {
    wrap(["expert"]);
    expect(screen.getByText("X")).toBeInTheDocument();
  });

  it("renders nothing when no tiers are charted", () => {
    const { container } = wrap([]);
    expect(container).toBeEmptyDOMElement();
  });

  it("exposes the label as its accessible name", () => {
    wrap(["hard", "expert"], "Difficulties: Hard, Expert");
    expect(screen.getByLabelText("Difficulties: Hard, Expert")).toBeInTheDocument();
  });
});
