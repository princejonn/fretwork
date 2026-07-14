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

  it("toggles the lyrics pref", () => {
    const onChange = vi.fn();
    wrap(base, onChange);
    fireEvent.click(screen.getByLabelText(/missing lyrics/i));
    expect(onChange).toHaveBeenCalledWith({ downloadLyrics: true });
  });

  // Charts are always extracted to a folder — there is deliberately no "save as a single .sng"
  // option, because an opaque archive can't be extended (lyrics injection, and whatever comes next).
  it("offers no .sng option", () => {
    wrap(base);
    expect(screen.queryByLabelText(/\.sng/i)).not.toBeInTheDocument();
  });
});
