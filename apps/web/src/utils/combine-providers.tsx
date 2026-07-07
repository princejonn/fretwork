import type { ComponentType, ReactNode } from "react";

interface CombineProvidersProps {
  /** Children-only providers, outermost first. Composed right-to-left so the array reads top-down. */
  providers: Array<ComponentType<{ children: ReactNode }>>;
  children: ReactNode;
}

/** Flatten a stack of context providers into one, avoiding the nesting pyramid at the app root. Each
 *  provider must take only `children` (wrap prop-taking ones in a self-contained component first). */
export const CombineProviders = ({
  providers,
  children,
}: CombineProvidersProps): ReactNode =>
  providers.reduceRight((acc, Provider) => <Provider>{acc}</Provider>, children);
