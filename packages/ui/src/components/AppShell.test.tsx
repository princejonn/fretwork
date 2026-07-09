import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { AppShell, type NavEntry } from "./AppShell";

// Force the desktop layout (permanent, inline sidebar — no portal) so the nav is queryable.
vi.stubGlobal("matchMedia", (query: string) => ({
  matches: true,
  media: query,
  onchange: null,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  addListener: vi.fn(),
  removeListener: vi.fn(),
  dispatchEvent: vi.fn(),
}));

const items: NavEntry[] = [
  { label: "Home", path: "/", icon: <span /> },
  { divider: true },
  { label: "Search", path: "/search", icon: <span /> },
];

const renderShell = (onNavigate = vi.fn()) => ({
  onNavigate,
  ...render(
    <ThemeProvider theme={theme}>
      <AppShell
        navItems={items}
        activePath="/"
        onNavigate={onNavigate}
        sidebarFooter={<span>footer</span>}
      >
        <div>content</div>
      </AppShell>
    </ThemeProvider>,
  ),
});

describe("AppShell", () => {
  it("renders nav links, a group divider, the footer, and children", () => {
    renderShell();
    expect(screen.getByText("Home")).toBeInTheDocument();
    expect(screen.getByText("Search")).toBeInTheDocument();
    expect(screen.getByText("footer")).toBeInTheDocument();
    expect(screen.getByText("content")).toBeInTheDocument();
    // the { divider: true } entry renders a separator
    expect(screen.getAllByRole("separator").length).toBeGreaterThanOrEqual(1);
  });

  it("navigates when a link is clicked", () => {
    const { onNavigate } = renderShell();
    screen.getByText("Search").click();
    expect(onNavigate).toHaveBeenCalledWith("/search");
  });

  it("renders the injected search node (desktop sticky bar)", () => {
    render(
      <ThemeProvider theme={theme}>
        <AppShell
          navItems={items}
          activePath="/"
          search={<div>search-slot</div>}
        >
          <div>content</div>
        </AppShell>
      </ThemeProvider>,
    );
    expect(screen.getByText("search-slot")).toBeInTheDocument();
  });
});
