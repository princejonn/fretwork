import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { CollageCard } from "./CollageCard";

const renderCard = (props: Parameters<typeof CollageCard>[0]) =>
  render(
    <ThemeProvider theme={theme}>
      <CollageCard {...props} />
    </ThemeProvider>,
  );

describe("CollageCard", () => {
  it("renders the title, subtitle, and a collage of the covers", () => {
    const { container } = renderCard({
      title: "Rock Band Network",
      subtitle: "2010 songs",
      tiles: ["a.jpg", "b.jpg", "c.jpg", "d.jpg"],
    });
    expect(screen.getByText("Rock Band Network")).toBeInTheDocument();
    expect(screen.getByText("2010 songs")).toBeInTheDocument();
    expect(container.querySelectorAll("img")).toHaveLength(4);
  });

  it("fires onClick when the row is activated", () => {
    const onClick = vi.fn();
    renderCard({ title: "Community", tiles: [], onClick });
    screen.getByText("Community").click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});
