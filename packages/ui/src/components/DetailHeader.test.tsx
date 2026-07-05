import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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
});
