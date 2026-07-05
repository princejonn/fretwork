import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { Breadcrumbs } from "./Breadcrumbs";

const renderCrumbs = (onNavigate = vi.fn()) =>
  render(
    <ThemeProvider theme={theme}>
      <Breadcrumbs
        items={[
          { label: "Home", path: "/" },
          { label: "Artists", path: "/artists" },
          { label: "Metallica" },
        ]}
        onNavigate={onNavigate}
      />
    </ThemeProvider>,
  );

describe("Breadcrumbs", () => {
  it("renders links for parents and plain text for the current crumb", () => {
    renderCrumbs();
    expect(screen.getByRole("button", { name: "Home" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Artists" })).toBeInTheDocument();
    // current crumb is not a link
    expect(screen.queryByRole("button", { name: "Metallica" })).not.toBeInTheDocument();
    expect(screen.getByText("Metallica")).toBeInTheDocument();
  });

  it("navigates on a parent crumb click", () => {
    const onNavigate = vi.fn();
    renderCrumbs(onNavigate);
    screen.getByRole("button", { name: "Artists" }).click();
    expect(onNavigate).toHaveBeenCalledWith("/artists");
  });
});
