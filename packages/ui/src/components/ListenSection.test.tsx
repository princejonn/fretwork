import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { theme } from "../theme/theme";
import { ListenSection, type ListenLink } from "./ListenSection";

const wrap = (links: ListenLink[]) =>
  render(
    <ThemeProvider theme={theme}>
      <ListenSection
        links={links}
        songLabel="Enter Sandman"
      />
    </ThemeProvider>,
  );

const link = (over: Partial<ListenLink>): ListenLink => ({
  provider: "spotify",
  url: "https://x",
  embedUrl: null,
  previewUrl: null,
  ...over,
});

describe("ListenSection", () => {
  it("renders nothing when the song has no links", () => {
    const { container } = wrap([]);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows one preview button, an embed per embeddable provider, and a store link per provider", () => {
    wrap([
      link({
        provider: "appleMusic",
        url: "https://music.apple.com/x",
        embedUrl: "https://embed.music.apple.com/x",
        previewUrl: "https://cdn/apple.m4a",
      }),
      link({
        provider: "deezer",
        url: "https://deezer.com/x",
        embedUrl: "https://widget.deezer.com/x",
        previewUrl: "https://cdn/deezer.mp3",
      }),
      link({ provider: "spotify", url: "https://open.spotify.com/x" }),
    ]);

    // One neutral preview button.
    expect(screen.getByRole("button")).toBeInTheDocument();
    // Embeds for the two embeddable providers.
    expect(screen.getByTitle(/Apple Music/)).toBeInTheDocument();
    expect(screen.getByTitle(/Deezer/)).toBeInTheDocument();
    // A store/webapp link for every provider (Apple + Deezer appear as embed AND link).
    expect(screen.getByRole("link", { name: /Apple Music/ })).toHaveAttribute(
      "href",
      "https://music.apple.com/x",
    );
    expect(screen.getByRole("link", { name: /Deezer/ })).toHaveAttribute(
      "href",
      "https://deezer.com/x",
    );
    expect(screen.getByRole("link", { name: /Spotify/ })).toHaveAttribute(
      "href",
      "https://open.spotify.com/x",
    );
  });

  it("still offers a preview when only a non-priority provider has a clip", () => {
    wrap([
      link({
        provider: "spotify",
        url: "https://x",
        previewUrl: "https://cdn/spotify.mp3",
      }),
    ]);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("shows no preview button when no provider has a clip", () => {
    wrap([link({ provider: "tidal", url: "https://tidal.com/x" })]);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /TIDAL/ })).toBeInTheDocument();
  });

  it("hides the preview button when showPreview is false (page owns it elsewhere)", () => {
    render(
      <ThemeProvider theme={theme}>
        <ListenSection
          links={[
            link({
              provider: "appleMusic",
              url: "https://music.apple.com/x",
              previewUrl: "https://cdn/apple.m4a",
            }),
          ]}
          showPreview={false}
        />
      </ThemeProvider>,
    );
    // no preview button…
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    // …but the store link still renders
    expect(screen.getByRole("link", { name: /Apple Music/ })).toBeInTheDocument();
  });
});
