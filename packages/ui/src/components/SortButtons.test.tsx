import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { SortButtons, type SortValue } from "./SortButtons";

const options = [
  { value: "songCount", label: "Songs" },
  { value: "name", label: "Name" },
  { value: "popularity", label: "Popularity" },
];

const renderIt = (value: SortValue[], onCycle = vi.fn()) =>
  render(
    <ThemeProvider theme={theme}>
      <SortButtons
        options={options}
        value={value}
        onCycle={onCycle}
      />
    </ThemeProvider>,
  );

describe("SortButtons", () => {
  it("marks active fields pressed and inactive ones not", () => {
    renderIt([{ field: "songCount", dir: "desc" }]);
    expect(screen.getByRole("button", { name: /Songs/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /Name/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("shows rank badges only when more than one field is active", () => {
    const { rerender } = renderIt([{ field: "songCount", dir: "desc" }]);
    expect(screen.getByRole("button", { name: "Songs" })).toBeInTheDocument(); // no rank

    rerender(
      <ThemeProvider theme={theme}>
        <SortButtons
          options={options}
          value={[
            { field: "popularity", dir: "desc" },
            { field: "songCount", dir: "asc" },
          ]}
          onCycle={vi.fn()}
        />
      </ThemeProvider>,
    );
    expect(screen.getByRole("button", { name: /Popularity/ })).toHaveTextContent("1");
    expect(screen.getByRole("button", { name: /Songs/ })).toHaveTextContent("2");
  });

  it("cycles a field on click", () => {
    const onCycle = vi.fn();
    renderIt([], onCycle);
    screen.getByRole("button", { name: "Name" }).click();
    expect(onCycle).toHaveBeenCalledWith("name");
  });
});
