import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { BulkDownloadButton, type BulkDownloadButtonProps } from "./BulkDownloadButton";

const wrap = (props: Partial<BulkDownloadButtonProps> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <BulkDownloadButton
        count={props.count ?? 3}
        onDownload={props.onDownload ?? vi.fn()}
        {...props}
      />
    </ThemeProvider>,
  );

describe("BulkDownloadButton", () => {
  it("shows the count and fires onDownload", () => {
    const onDownload = vi.fn();
    wrap({ count: 3, onDownload });
    fireEvent.click(screen.getByRole("button", { name: /download 3 songs/i }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it("pluralises a single song", () => {
    wrap({ count: 1 });
    expect(screen.getByRole("button", { name: /download 1 song$/i })).toBeInTheDocument();
  });

  it("is a disabled 'all in library' state at zero", () => {
    const onDownload = vi.fn();
    wrap({ count: 0, onDownload });
    const btn = screen.getByRole("button", { name: /all in your library/i });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onDownload).not.toHaveBeenCalled();
  });

  it("shows a disabled checking state while counting", () => {
    wrap({ count: 5, loading: true });
    expect(screen.getByRole("button", { name: /checking/i })).toBeDisabled();
  });

  it("disables while a download is running", () => {
    wrap({ count: 5, downloading: true });
    expect(screen.getByRole("button", { name: /download 5 songs/i })).toBeDisabled();
  });
});
