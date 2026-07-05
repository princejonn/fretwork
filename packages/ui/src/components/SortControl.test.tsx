import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { SortControl } from "./SortControl";

const options = [
  { value: "popularity", label: "Popularity" },
  { value: "name", label: "Name" },
];

const renderControl = (props: Partial<Parameters<typeof SortControl>[0]> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <SortControl
        options={options}
        value="popularity"
        dir="desc"
        onChange={props.onChange ?? vi.fn()}
        {...props}
      />
    </ThemeProvider>,
  );

describe("SortControl", () => {
  it("shows the current field", () => {
    renderControl();
    expect(screen.getByText("Popularity")).toBeInTheDocument();
  });

  it("toggles direction, keeping the field", () => {
    const onChange = vi.fn();
    renderControl({ onChange, dir: "desc" });
    screen.getByRole("button", { name: /descending/i }).click();
    expect(onChange).toHaveBeenCalledWith("popularity", "asc");
  });
});
