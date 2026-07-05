import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { theme } from "../theme/theme";
import { LanguageSwitcher } from "./LanguageSwitcher";

const languages = [
  { code: "en-GB", label: "English (UK)", flag: "gb" },
  { code: "nb-NO", label: "Norsk", flag: "no" },
];

const renderSwitcher = (props: Partial<Parameters<typeof LanguageSwitcher>[0]> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <LanguageSwitcher
        languages={languages}
        current="en-GB"
        onChange={props.onChange ?? vi.fn()}
        {...props}
      />
    </ThemeProvider>,
  );

describe("LanguageSwitcher", () => {
  it("shows the current language label", () => {
    renderSwitcher();
    expect(screen.getByRole("button")).toHaveTextContent("English (UK)");
  });

  it("opens the menu and emits the chosen code", async () => {
    const onChange = vi.fn();
    renderSwitcher({ onChange });
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(await screen.findByRole("menuitem", { name: /Norsk/ }));
    expect(onChange).toHaveBeenCalledWith("nb-NO");
  });
});
