import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { DetailHeader } from "./DetailHeader";

const renderHeader = (props: Parameters<typeof DetailHeader>[0]) =>
  render(
    <ThemeProvider theme={theme}>
      <DetailHeader {...props} />
    </ThemeProvider>,
  );

describe("DetailHeader", () => {
  it("renders title, subtitle and art", () => {
    renderHeader({
      title: "Metallica",
      subtitle: "192 songs",
      imageUrl: "https://cdn/x.jpg",
    });
    expect(screen.getByRole("heading", { name: "Metallica" })).toBeInTheDocument();
    expect(screen.getByText("192 songs")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Metallica" })).toHaveAttribute(
      "src",
      "https://cdn/x.jpg",
    );
  });

  it("shows a placeholder (no img) when there is no art", () => {
    renderHeader({ title: "Obscure", imageUrl: null });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Obscure" })).toBeInTheDocument();
  });

  it("makes the art clickable via onImageClick", () => {
    const onImageClick = vi.fn();
    renderHeader({ title: "Muse", imageUrl: "https://cdn/a.jpg", onImageClick });
    fireEvent.click(screen.getByRole("img", { name: "Muse" }));
    expect(onImageClick).toHaveBeenCalledOnce();
  });

  it("renders an overlay node on the art (e.g. an artist avatar)", () => {
    renderHeader({
      title: "Muse",
      imageUrl: "https://cdn/a.jpg",
      imageOverlay: <span>OVERLAY</span>,
    });
    expect(screen.getByText("OVERLAY")).toBeInTheDocument();
  });

  it("renders a collage from tiles when there's no single image", () => {
    const { container } = renderHeader({
      title: "Rock Band Network",
      imageUrl: null,
      imageTiles: ["a.jpg", "b.jpg", "c.jpg", "d.jpg"],
    });
    expect(container.querySelectorAll("img")).toHaveLength(4);
  });
});
