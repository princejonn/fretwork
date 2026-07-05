import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { FilterSelect } from "./FilterSelect";

const options = [
  { value: "guitar", label: "Guitar" },
  { value: "drums", label: "Drums" },
  { value: "bass", label: "Bass" },
];

const renderSelect = (value: string[], onChange = vi.fn()) =>
  render(
    <ThemeProvider theme={theme}>
      <FilterSelect
        label="Instruments"
        options={options}
        value={value}
        onChange={onChange}
      />
    </ThemeProvider>,
  );

describe("FilterSelect", () => {
  it("shows the single selected label collapsed", () => {
    renderSelect(["guitar"]);
    expect(screen.getByText("Guitar")).toBeInTheDocument();
  });

  it("adds a value on pick", async () => {
    const onChange = vi.fn();
    renderSelect(["guitar"], onChange);
    fireEvent.mouseDown(screen.getByRole("combobox"));
    fireEvent.click(await screen.findByRole("option", { name: "Drums" }));
    expect(onChange).toHaveBeenCalledWith(["guitar", "drums"]);
  });

  it("removes a value on unpick", async () => {
    const onChange = vi.fn();
    renderSelect(["guitar", "drums"], onChange);
    fireEvent.mouseDown(screen.getByRole("combobox"));
    fireEvent.click(await screen.findByRole("option", { name: "Guitar" }));
    expect(onChange).toHaveBeenCalledWith(["drums"]);
  });
});
