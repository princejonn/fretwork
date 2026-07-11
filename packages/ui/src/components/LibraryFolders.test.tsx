import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { LibraryFolders, type LibraryFoldersProps } from "./LibraryFolders";

const wrap = (props: Partial<LibraryFoldersProps> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <LibraryFolders
        folders={props.folders ?? []}
        onAdd={props.onAdd ?? vi.fn()}
        onRemove={props.onRemove ?? vi.fn()}
        onSetDefault={props.onSetDefault ?? vi.fn()}
      />
    </ThemeProvider>,
  );

describe("LibraryFolders", () => {
  it("shows the empty hint + an add button, and fires onAdd", () => {
    const onAdd = vi.fn();
    wrap({ onAdd });
    expect(screen.getByText(/no library folders/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /add folder/i }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it("lists folders, marks the default, and fires setDefault/remove with the path", () => {
    const onRemove = vi.fn();
    const onSetDefault = vi.fn();
    wrap({
      folders: [
        { path: "/a/Songs", isDefault: true },
        { path: "/b/Songs", isDefault: false },
      ],
      onRemove,
      onSetDefault,
    });
    expect(screen.getByText("/a/Songs")).toBeInTheDocument();

    const radios = screen.getAllByRole("radio");
    expect(radios[0]).toBeChecked(); // the default
    expect(radios[1]).not.toBeChecked();

    fireEvent.click(radios[1]);
    expect(onSetDefault).toHaveBeenCalledWith("/b/Songs");

    fireEvent.click(screen.getAllByRole("button", { name: /remove/i })[0]);
    expect(onRemove).toHaveBeenCalledWith("/a/Songs");
  });
});
