import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { theme } from "../theme/theme";
import { InstrumentIcon } from "./InstrumentIcon";

const renderIcon = (props: Parameters<typeof InstrumentIcon>[0]) =>
  render(
    <ThemeProvider theme={theme}>
      <InstrumentIcon {...props} />
    </ThemeProvider>,
  );

describe("InstrumentIcon", () => {
  it("renders the config icon with the label as alt/tooltip", () => {
    renderIcon({
      iconUrl: "https://static.enchor.us/instrument-drums.png",
      label: "Drums",
    });
    const img = screen.getByRole("img", { name: "Drums" });
    expect(img).toHaveAttribute("src", "https://static.enchor.us/instrument-drums.png");
    expect(img).toHaveAttribute("title", "Drums");
  });

  it("falls back to the label text when config has no icon", () => {
    renderIcon({ iconUrl: null, label: "Vocals" });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("Vocals")).toBeInTheDocument();
  });

  it("rings a required instrument green (match)", () => {
    const { container } = renderIcon({
      iconUrl: "g.png",
      label: "Guitar",
      highlight: "match",
    });
    expect(container.querySelector('[data-highlighted="match"]')).toBeInTheDocument();
  });

  it("rings a merely-wanted instrument purple (preferred)", () => {
    const { container } = renderIcon({
      iconUrl: "g.png",
      label: "Guitar",
      highlight: "preferred",
    });
    expect(container.querySelector('[data-highlighted="preferred"]')).toBeInTheDocument();
  });

  it("is not highlighted by default", () => {
    const { container } = renderIcon({ iconUrl: "g.png", label: "Guitar" });
    expect(container.querySelector("[data-highlighted]")).not.toBeInTheDocument();
  });
});
