import { providerMeta } from "./providers";

export interface ProviderIconProps {
  provider: string;
  size?: number;
}

/** A brand glyph for a music provider (inline simple-icons path). Decorative — the surrounding
 *  button/label carries the accessible name, so it's `aria-hidden`. Colour follows `currentColor`. */
export const ProviderIcon = ({ provider, size = 20 }: ProviderIconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path d={providerMeta(provider).path} />
  </svg>
);
