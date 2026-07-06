import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { RangeField } from "./RangeField";

const renderIt = (props: Parameters<typeof RangeField>[0]) =>
  render(
    <ThemeProvider theme={theme}>
      <RangeField {...props} />
    </ThemeProvider>,
  );

describe("RangeField", () => {
  it("commits the parsed min on blur, leaving an empty end null", () => {
    const onChange = vi.fn();
    renderIt({ label: "Year", min: null, max: null, onChange });
    const [lo] = screen.getAllByRole("spinbutton");
    fireEvent.change(lo, { target: { value: "1980" } });
    fireEvent.blur(lo);
    expect(onChange).toHaveBeenCalledWith(1980, null);
  });

  it("commits both ends", () => {
    const onChange = vi.fn();
    renderIt({ label: "Year", min: null, max: null, onChange });
    const [lo, hi] = screen.getAllByRole("spinbutton");
    fireEvent.change(lo, { target: { value: "1980" } });
    fireEvent.change(hi, { target: { value: "1990" } });
    fireEvent.blur(hi);
    expect(onChange).toHaveBeenLastCalledWith(1980, 1990);
  });

  it("seeds the inputs from the committed min/max", () => {
    renderIt({ label: "Length", min: 120, max: 300, onChange: vi.fn() });
    const [lo, hi] = screen.getAllByRole("spinbutton");
    expect(lo).toHaveValue(120);
    expect(hi).toHaveValue(300);
  });
});
