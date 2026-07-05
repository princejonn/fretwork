import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { MediaCard } from "./MediaCard";

const renderCard = (props: Parameters<typeof MediaCard>[0]) =>
  render(
    <ThemeProvider theme={theme}>
      <MediaCard {...props} />
    </ThemeProvider>,
  );

describe("MediaCard", () => {
  it("renders the proxy art with the title as alt text", () => {
    renderCard({
      title: "Metallica",
      subtitle: "192 songs",
      imageUrl: "https://cdn/x.jpg",
    });
    const img = screen.getByRole("img", { name: "Metallica" });
    expect(img).toHaveAttribute("src", "https://cdn/x.jpg");
    expect(screen.getByText("192 songs")).toBeInTheDocument();
  });

  it("shows a placeholder (no img) when the proxy has no art", () => {
    renderCard({ title: "Obscure Artist", imageUrl: null });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("Obscure Artist")).toBeInTheDocument();
  });

  it("fires onClick when the tile is activated", async () => {
    const onClick = vi.fn();
    renderCard({ title: "Green Day", imageUrl: null, onClick });
    screen.getByText("Green Day").click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});
