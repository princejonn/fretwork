import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { PreviewButton } from "./PreviewButton";

// jsdom has no real media element, so stub the Audio the hook constructs on click. A class (not an
// arrow) is required — the hook calls `new Audio(url)`.
const created: FakeAudio[] = [];

class FakeAudio {
  play = vi.fn().mockResolvedValue(undefined);
  pause = vi.fn();
  addEventListener = vi.fn();
  currentTime = 0;
  duration = 30;
  constructor(public src: string) {
    created.push(this);
  }
}

const renderBtn = (url: string) =>
  render(
    <ThemeProvider theme={theme}>
      <PreviewButton url={url} />
    </ThemeProvider>,
  );

describe("PreviewButton", () => {
  beforeEach(() => {
    created.length = 0;
    vi.stubGlobal("Audio", FakeAudio);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("builds and plays the preview url on click", () => {
    renderBtn("https://cdn/clip.mp3");
    fireEvent.click(screen.getByRole("button"));

    expect(created).toHaveLength(1);
    expect(created[0].src).toBe("https://cdn/clip.mp3");
    expect(created[0].play).toHaveBeenCalledOnce();
  });

  it("pauses the currently-playing preview when another one starts (one at a time)", () => {
    render(
      <ThemeProvider theme={theme}>
        <PreviewButton url="https://cdn/one.mp3" />
        <PreviewButton url="https://cdn/two.mp3" />
      </ThemeProvider>,
    );
    const [first, second] = screen.getAllByRole("button");

    fireEvent.click(first);
    expect(created).toHaveLength(1);
    expect(created[0].play).toHaveBeenCalledOnce();

    fireEvent.click(second);
    expect(created).toHaveLength(2);
    expect(created[1].play).toHaveBeenCalledOnce();
    // starting the second preview pauses the first
    expect(created[0].pause).toHaveBeenCalled();
  });
});
