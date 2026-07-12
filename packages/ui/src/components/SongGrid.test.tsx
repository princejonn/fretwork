import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SONG_CARD_MIN_WIDTH, SongGrid } from "./SongGrid";

describe("SongGrid", () => {
  it("renders its children", () => {
    render(
      <SongGrid>
        <div>card-1</div>
        <div>card-2</div>
      </SongGrid>,
    );
    expect(screen.getByText("card-1")).toBeInTheDocument();
    expect(screen.getByText("card-2")).toBeInTheDocument();
  });

  it("lays out as an auto-fill grid keyed off SONG_CARD_MIN_WIDTH", () => {
    const { container } = render(
      <SongGrid>
        <div>card</div>
      </SongGrid>,
    );
    const grid = container.firstElementChild as HTMLElement;
    expect(grid).toHaveStyle({
      display: "grid",
      gridTemplateColumns: `repeat(auto-fill, minmax(${SONG_CARD_MIN_WIDTH}px, 1fr))`,
    });
  });
});
