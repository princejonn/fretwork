// @vitest-environment jsdom
// The web workspace has no vitest config of its own — its default env is node (see
// browser-settings-store.test.ts). This container renders React + MUI, so it opts into jsdom via the
// docblock above and pulls the jest-dom matchers + the shared i18next singleton (so `t()` resolves the
// bundled en-GB copy) in-file, exactly as the ui/api-client vitest.setup.ts files do globally.
import "@testing-library/jest-dom/vitest";
import "@fretwork/i18n";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { GlobalSearchContainer } from "./GlobalSearchContainer";

// No `globals: true` in the web workspace, so RTL's auto-cleanup afterEach isn't registered — do it
// by hand, otherwise each render's DOM leaks into the next test (duplicate textboxes).
afterEach(cleanup);

/** Surfaces the current location so a test can observe navigation the container triggers. */
const LocationDisplay = () => {
  const { pathname, search } = useLocation();
  return <div data-testid="location">{`${pathname}${search}`}</div>;
};

/** Stands in for clicking a search result — navigates to a song detail route. */
const GoToSong = () => {
  const navigate = useNavigate();
  return (
    <button
      data-testid="go-song"
      onClick={() => navigate("/songs/abc")}
    >
      open song
    </button>
  );
};

const renderAt = (entry: string) =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <GlobalSearchContainer />
      <LocationDisplay />
    </MemoryRouter>,
  );

describe("GlobalSearchContainer", () => {
  it("navigates to /search?q=<typed> when used from another page (after the debounce)", async () => {
    renderAt("/artists");

    const input = screen.getByRole("textbox");
    // The debounced effect only writes once the value has held still for 300ms.
    fireEvent.change(input, { target: { value: "metallica" } });

    // Nothing yet — still within the debounce window, so we're on /artists.
    expect(screen.getByTestId("location")).toHaveTextContent("/artists");

    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent("/search?q=metallica"),
    );
  });

  it("URL-encodes the typed query when navigating", async () => {
    renderAt("/artists");

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "guns n roses" } });

    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent(
        "/search?q=guns%20n%20roses",
      ),
    );
  });

  it("adopts an existing ?q from the URL when landing on /search", () => {
    renderAt("/search?q=metallica");

    expect(screen.getByRole("textbox")).toHaveValue("metallica");
  });

  it("keeps the field and stays put when leaving /search for a result (no bounce)", async () => {
    render(
      <MemoryRouter initialEntries={["/search?q=paramore"]}>
        <GlobalSearchContainer />
        <GoToSong />
        <LocationDisplay />
      </MemoryRouter>,
    );
    expect(screen.getByRole("textbox")).toHaveValue("paramore");

    fireEvent.click(screen.getByTestId("go-song"));

    // Immediately on the song page with the field intact...
    expect(screen.getByTestId("location")).toHaveTextContent("/songs/abc");
    expect(screen.getByRole("textbox")).toHaveValue("paramore");

    // ...and it stays there past the debounce window — no bounce back to /search, no cleared ?q.
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(screen.getByTestId("location")).toHaveTextContent("/songs/abc");
    expect(screen.getByRole("textbox")).toHaveValue("paramore");
  });

  it("renders the translated placeholder from the bundled locale", () => {
    renderAt("/artists");

    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "Search songs…");
  });
});
