import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { CoverCard } from "./CoverCard";

const renderCard = (props: Parameters<typeof CoverCard>[0]) =>
  render(
    <ThemeProvider theme={theme}>
      <CoverCard {...props} />
    </ThemeProvider>,
  );

describe("CoverCard", () => {
  it("shows the box art only — the name is on the cover, so there's no caption", () => {
    renderCard({ title: "Guitar Hero III", imageUrl: "https://cdn/gh3.jpg" });
    expect(screen.getByRole("img", { name: "Guitar Hero III" })).toHaveAttribute(
      "src",
      "https://cdn/gh3.jpg",
    );
    // the title lives on the art — not repeated as a caption below
    expect(screen.queryByText("Guitar Hero III")).not.toBeInTheDocument();
  });

  it("falls back to a captioned placeholder when there's no art", () => {
    renderCard({ title: "Obscure Game", subtitle: "12 songs", imageUrl: null });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("Obscure Game")).toBeInTheDocument();
    expect(screen.getByText("12 songs")).toBeInTheDocument();
  });

  it("fires onClick when the tile is activated", () => {
    const onClick = vi.fn();
    renderCard({ title: "GH", imageUrl: null, onClick });
    screen.getByText("GH").click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});
