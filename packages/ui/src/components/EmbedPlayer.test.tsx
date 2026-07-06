import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmbedPlayer } from "./EmbedPlayer";

describe("EmbedPlayer", () => {
  it("renders a lazy iframe pointing at the embed url", () => {
    render(
      <EmbedPlayer
        provider="deezer"
        embedUrl="https://widget.deezer.com/x"
        title="Enter Sandman on Deezer"
      />,
    );
    const frame = screen.getByTitle("Enter Sandman on Deezer");
    expect(frame).toHaveAttribute("src", "https://widget.deezer.com/x");
    expect(frame).toHaveAttribute("loading", "lazy");
  });
});
