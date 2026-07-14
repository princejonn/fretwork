import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import {
  DownloadPreferences,
  type DownloadPreferencesValue,
} from "./DownloadPreferences";

const base: DownloadPreferencesValue = {
  downloadVideos: true,
  downloadLyrics: false,
  lyricsOffsetMs: 0,
  chartFolderName: "{artist}",
};

const wrap = (value: DownloadPreferencesValue, onChange = vi.fn()) =>
  render(
    <ThemeProvider theme={theme}>
      <DownloadPreferences
        value={value}
        onChange={onChange}
      />
    </ThemeProvider>,
  );

describe("DownloadPreferences", () => {
  it("shows the folder-naming field and toggles a pref", () => {
    const onChange = vi.fn();
    wrap(base, onChange);
    expect(screen.getByLabelText(/folder naming/i)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/background videos/i));
    expect(onChange).toHaveBeenCalledWith({ downloadVideos: false });
  });

  // Lyrics injection is PARKED — the words land seconds early and there's no automatic fix yet, so the
  // controls are not offered at all. We ship nothing rather than something wrong.
  it("hides the lyrics controls by default (feature parked)", () => {
    wrap(base);
    expect(screen.queryByLabelText(/missing lyrics/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/timing offset/i)).not.toBeInTheDocument();
  });

  it("shows and toggles the lyrics controls when enabled", () => {
    const onChange = vi.fn();
    render(
      <ThemeProvider theme={theme}>
        <DownloadPreferences
          value={base}
          onChange={onChange}
          lyricsEnabled
        />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByLabelText(/missing lyrics/i));
    expect(onChange).toHaveBeenCalledWith({ downloadLyrics: true });
    expect(screen.getByLabelText(/timing offset/i)).toBeInTheDocument();
  });

  // Charts are always extracted to a folder — there is deliberately no "save as a single .sng"
  // option, because an opaque archive can't be extended (lyrics injection, and whatever comes next).
  it("offers no .sng option", () => {
    wrap(base);
    expect(screen.queryByLabelText(/\.sng/i)).not.toBeInTheDocument();
  });
});
