import type { ComponentType, FC, PropsWithChildren, ReactNode } from "react";

type CombineProvidersProps = PropsWithChildren<{
  /** Children-only providers, outermost first. Composed right-to-left so the array reads top-down. */
  providers: Array<ComponentType<PropsWithChildren>>;
}>;

/** Flatten a stack of context providers into one, avoiding the nesting pyramid at the app root. Each
 *  provider must take only `children` (wrap prop-taking ones in a self-contained component first). */
export const CombineProviders: FC<CombineProvidersProps> = ({ providers, children }) =>
  providers.reduceRight<ReactNode>(
    (acc, Provider) => <Provider>{acc}</Provider>,
    children,
  );
