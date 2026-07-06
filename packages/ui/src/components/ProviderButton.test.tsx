import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { theme } from "../theme/theme";
import { ProviderButton } from "./ProviderButton";

const renderBtn = (props: Parameters<typeof ProviderButton>[0]) =>
  render(
    <ThemeProvider theme={theme}>
      <ProviderButton {...props} />
    </ThemeProvider>,
  );

describe("ProviderButton", () => {
  it("links to the provider store/webapp url in a new tab, labelled with the brand", () => {
    renderBtn({ provider: "spotify", url: "https://open.spotify.com/track/x" });
    const link = screen.getByRole("link", { name: /Spotify/ });
    expect(link).toHaveAttribute("href", "https://open.spotify.com/track/x");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  });

  it("uses the label override when given", () => {
    renderBtn({
      provider: "itunes",
      url: "https://itunes.example/x",
      label: "iTunes Store",
    });
    expect(screen.getByRole("link", { name: /iTunes Store/ })).toBeInTheDocument();
  });
});
