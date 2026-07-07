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
  ...over,
});

describe("ListenSection", () => {
  it("renders nothing when the song has no links", () => {
    const { container } = wrap([]);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders an embed per embeddable provider and a store link per provider — no preview button", () => {
    wrap([
      link({
        provider: "appleMusic",
        url: "https://music.apple.com/x",
        embedUrl: "https://embed.music.apple.com/x",
      }),
      link({
        provider: "deezer",
        url: "https://deezer.com/x",
        embedUrl: "https://widget.deezer.com/x",
      }),
      link({ provider: "spotify", url: "https://open.spotify.com/x" }),
    ]);

    // Previews now ride the app-wide player — no button here.
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    // Embeds for the two embeddable providers.
    expect(screen.getByTitle(/Apple Music/)).toBeInTheDocument();
    expect(screen.getByTitle(/Deezer/)).toBeInTheDocument();
    // A store/webapp link for every provider.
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

  it("renders only external links when no provider is embeddable", () => {
    wrap([link({ provider: "tidal", url: "https://tidal.com/x" })]);
    expect(screen.getByRole("link", { name: /TIDAL/ })).toBeInTheDocument();
    expect(screen.queryByTitle(/TIDAL/)).not.toBeInTheDocument(); // no embed iframe
  });
});
