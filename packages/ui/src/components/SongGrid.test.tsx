import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SONG_CARD_COLUMNS, SongGrid, toGridColumns } from "./SongGrid";

describe("toGridColumns", () => {
  it("turns a breakpoint→count map into repeat() track values", () => {
    expect(toGridColumns({ xs: 1, md: 2, lg: 3 })).toEqual({
      xs: "repeat(1, 1fr)",
      md: "repeat(2, 1fr)",
      lg: "repeat(3, 1fr)",
    });
  });

  it("SONG_CARD_COLUMNS is the shared 1 / 2 / 3 density", () => {
    expect(SONG_CARD_COLUMNS).toEqual({ xs: 1, md: 2, lg: 3 });
  });
});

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
});
