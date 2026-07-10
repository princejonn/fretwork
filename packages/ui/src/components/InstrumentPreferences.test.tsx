import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { InstrumentPreferences, type InstrumentChoice } from "./InstrumentPreferences";

const guitar: InstrumentChoice = {
  key: "guitar",
  label: "Guitar",
  required: true,
  difficulties: [
    { key: "hard", label: "Hard", required: true },
    { key: "expert", label: "Expert", required: false },
  ],
};
const drums: InstrumentChoice = {
  key: "drums",
  label: "Drums",
  required: true,
  difficulties: [],
};

const renderIt = (onChange = vi.fn(), instruments = [guitar, drums]) => {
  render(
    <ThemeProvider theme={theme}>
      <InstrumentPreferences
        instruments={instruments}
        availableInstruments={[{ key: "bass", label: "Bass" }]}
        allDifficulties={[
          { key: "expert", label: "Expert" },
          { key: "hard", label: "Hard" },
          { key: "medium", label: "Medium" },
          { key: "easy", label: "Easy" },
        ]}
        onChange={onChange}
      />
    </ThemeProvider>,
  );
  return onChange;
};

describe("InstrumentPreferences", () => {
  it("renders each instrument with a collapsed difficulty summary", () => {
    renderIt();
    expect(screen.getAllByText("Guitar").length).toBeGreaterThan(0);
    // guitar: its ordered tiers, the required one tagged; drums: no preference.
    expect(screen.getByText(/Hard \(required\).*Expert/)).toBeInTheDocument();
    expect(screen.getByText("Any difficulty")).toBeInTheDocument();
  });

  it("hides the summary once a row is expanded (drops down into the editor)", () => {
    renderIt();
    expect(screen.getByText(/Hard \(required\)/)).toBeInTheDocument();
    // Expand guitar (first "edit difficulty" toggle).
    fireEvent.click(screen.getAllByRole("button", { name: /edit difficulty/i })[0]);
    expect(screen.queryByText(/Hard \(required\)/)).not.toBeInTheDocument();
  });

  it("adds an instrument from the chip row", () => {
    const onChange = renderIt();
    fireEvent.click(screen.getByRole("button", { name: /bass/i }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const next = onChange.mock.calls[0][0] as InstrumentChoice[];
    expect(next.map((i) => i.key)).toEqual(["guitar", "drums", "bass"]);
    expect(next[2]).toMatchObject({ key: "bass", required: false, difficulties: [] });
  });
});
