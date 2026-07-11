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
  isSng: false,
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
  it("shows the folder-naming field for a chart folder and toggles a pref", () => {
    const onChange = vi.fn();
    wrap(base, onChange);
    expect(screen.getByLabelText(/folder naming/i)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/background videos/i));
    expect(onChange).toHaveBeenCalledWith({ downloadVideos: false });
  });

  it("hides the folder-naming field when downloading as a single .sng", () => {
    wrap({ ...base, isSng: true });
    expect(screen.queryByLabelText(/folder naming/i)).not.toBeInTheDocument();
  });
});
