import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProviderIcon } from "./ProviderIcon";
import { PROVIDER_META } from "./providers";

describe("ProviderIcon", () => {
  it("renders the provider's brand path", () => {
    const { container } = render(<ProviderIcon provider="spotify" />);
    expect(container.querySelector("path")).toHaveAttribute(
      "d",
      PROVIDER_META.spotify.path,
    );
  });

  it("is decorative (aria-hidden)", () => {
    const { container } = render(<ProviderIcon provider="deezer" />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
