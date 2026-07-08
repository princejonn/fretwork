import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { SongCard, type SongCardProps } from "./SongCard";

const wrap = (props: Partial<SongCardProps> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <SongCard
        title="Song"
        subtitle="Artist"
        imageUrl="a.png"
        {...props}
      />
    </ThemeProvider>,
  );

describe("SongCard", () => {
  it("renders title + subtitle + art", () => {
    const { container } = wrap();
    expect(screen.getByText("Song")).toBeInTheDocument();
    expect(screen.getByText("Artist")).toBeInTheDocument();
    expect(container.querySelector("img")).toHaveAttribute("src", "a.png");
  });

  it("shows no play control when not playable", () => {
    wrap({ playable: false, playLabel: "Play" });
    expect(screen.queryByRole("button", { name: "Play" })).not.toBeInTheDocument();
  });

  it("plays without opening the song (play button stops propagation)", () => {
    const onOpen = vi.fn();
    const onToggle = vi.fn();
    wrap({ playable: true, onOpen, onToggle, playLabel: "Play" });
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("opens the song when the title is clicked", () => {
    const onOpen = vi.fn();
    wrap({ onOpen });
    fireEvent.click(screen.getByText("Song"));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("shows a checkbox for bulk selection and reports changes", () => {
    const onSelectChange = vi.fn();
    wrap({ selectable: true, selected: false, onSelectChange, selectLabel: "Select" });
    const box = screen.getByRole("checkbox", { name: "Select" });
    fireEvent.click(box);
    expect(onSelectChange).toHaveBeenCalledWith(true);
  });

  it("previews the instruments the download would give", () => {
    const { container } = wrap({
      instruments: [
        { key: "guitar", label: "Guitar", iconUrl: "g.png", highlight: "match" },
        { key: "drums", label: "Drums", iconUrl: "d.png" },
      ],
    });
    // the art img + 2 instrument icons
    expect(container.querySelectorAll("img")).toHaveLength(3);
    expect(container.querySelector('[data-highlighted="match"]')).toBeInTheDocument();
  });

  it("shows the picked chart's difficulty badge", () => {
    wrap({
      difficulty: ["hard", "expert"],
      difficultyLabel: "Difficulties: Hard, Expert",
    });
    expect(screen.getByText("HX")).toBeInTheDocument();
  });

  it("opens a per-instrument intensity popover when the instruments row is clicked", () => {
    wrap({
      instruments: [
        {
          key: "guitar",
          label: "Guitar",
          iconUrl: "g.png",
          difficulties: ["hard", "expert"],
          rating: 5,
        },
        {
          key: "drums",
          label: "Drums",
          iconUrl: "d.png",
          difficulties: ["expert"],
          rating: null,
        },
      ],
      instrumentsLabel: "Instrument difficulty and intensity",
    });
    // popover content is not mounted until the row is clicked
    expect(screen.queryByText("Guitar")).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Instrument difficulty and intensity" }),
    );
    // each instrument row shows its label + its own difficulty badge in the popover
    expect(screen.getByText("Guitar")).toBeInTheDocument();
    expect(screen.getByText("Drums")).toBeInTheDocument();
    expect(screen.getByText("HX")).toBeInTheDocument(); // guitar's per-instrument tiers
  });

  it("replaces the checkbox with an in-library badge when owned", () => {
    wrap({
      selectable: true,
      inLibrary: true,
      inLibraryLabel: "In library",
    });
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getByLabelText("In library")).toBeInTheDocument();
  });
});
