import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { TextFilterField } from "./TextFilterField";

const renderIt = (props: Parameters<typeof TextFilterField>[0]) =>
  render(
    <ThemeProvider theme={theme}>
      <TextFilterField {...props} />
    </ThemeProvider>,
  );

describe("TextFilterField", () => {
  it("commits the trimmed value on blur", () => {
    const onCommit = vi.fn();
    renderIt({ label: "Album", value: "", onCommit });
    const input = screen.getByLabelText("Album");
    fireEvent.change(input, { target: { value: "  puppets  " } });
    fireEvent.blur(input);
    expect(onCommit).toHaveBeenCalledWith("puppets");
  });

  it("commits on Enter", () => {
    const onCommit = vi.fn();
    renderIt({ label: "Album", value: "", onCommit });
    const input = screen.getByLabelText("Album");
    fireEvent.change(input, { target: { value: "dookie" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onCommit).toHaveBeenCalledWith("dookie");
  });

  it("does not re-commit an unchanged value", () => {
    const onCommit = vi.fn();
    renderIt({ label: "Album", value: "x", onCommit });
    fireEvent.blur(screen.getByLabelText("Album"));
    expect(onCommit).not.toHaveBeenCalled();
  });
});
