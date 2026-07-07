import { ThemeProvider } from "@mui/material/styles";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { theme } from "../theme/theme";
import { CoverCollage } from "./CoverCollage";

const renderCollage = (tiles: string[]) =>
  render(
    <ThemeProvider theme={theme}>
      <CoverCollage tiles={tiles} />
    </ThemeProvider>,
  );

describe("CoverCollage", () => {
  it("renders a 2×2 grid of four covers", () => {
    const { container } = renderCollage(["a.jpg", "b.jpg", "c.jpg", "d.jpg"]);
    expect(container.querySelectorAll("img")).toHaveLength(4);
  });

  it("renders only the real covers for fewer than four (blanks are muted, not imgs)", () => {
    const { container } = renderCollage(["a.jpg", "b.jpg"]);
    expect(container.querySelectorAll("img")).toHaveLength(2);
  });

  it("renders a single cover as one image", () => {
    const { container } = renderCollage(["only.jpg"]);
    const imgs = container.querySelectorAll("img");
    expect(imgs).toHaveLength(1);
    expect(imgs[0]).toHaveAttribute("src", "only.jpg");
  });

  it("shows a placeholder (no imgs) when there are no covers", () => {
    const { container } = renderCollage([]);
    expect(container.querySelectorAll("img")).toHaveLength(0);
  });
});
