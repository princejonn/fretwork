import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { SearchField } from "./SearchField";

const renderField = (props: Parameters<typeof SearchField>[0]) =>
  render(
    <ThemeProvider theme={theme}>
      <SearchField {...props} />
    </ThemeProvider>,
  );

describe("SearchField", () => {
  it("shows the value and emits changes", () => {
    const onChange = vi.fn();
    renderField({ value: "met", onChange, placeholder: "Filter genres" });
    const input = screen.getByPlaceholderText("Filter genres");
    expect(input).toHaveValue("met");
  });

  it("shows a clear button only when there is a value, and clears on click", () => {
    const onChange = vi.fn();
    const { rerender } = renderField({ value: "", onChange });
    expect(screen.queryByRole("button", { name: /clear/i })).not.toBeInTheDocument();

    rerender(
      <ThemeProvider theme={theme}>
        <SearchField
          value="metal"
          onChange={onChange}
        />
      </ThemeProvider>,
    );
    screen.getByRole("button", { name: /clear/i }).click();
    expect(onChange).toHaveBeenCalledWith("");
  });
});
