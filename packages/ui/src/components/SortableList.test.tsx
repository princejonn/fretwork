import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { SortableList } from "./SortableList";

const items = [
  { id: "1", name: "A" },
  { id: "2", name: "B" },
  { id: "3", name: "C" },
];

const wrap = (onReorder = vi.fn()) =>
  render(
    <ThemeProvider theme={theme}>
      <SortableList
        items={items}
        onReorder={onReorder}
        renderItem={(i) => <span>{i.name}</span>}
      />
    </ThemeProvider>,
  );

describe("SortableList", () => {
  it("renders each item's content with a drag handle", () => {
    wrap();
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.getByText("B")).toBeInTheDocument();
    expect(screen.getByText("C")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Drag to reorder" })).toHaveLength(3);
  });
});
