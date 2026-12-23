import type { SerializedFilter } from './filters.ts';
import { instrumentFile } from '../instrument-file.ts';
import { toPosix } from '../paths.ts';
import { deserializeFilters } from './filters.ts';

// A type alias, not an interface: Turbopack's option type needs the index signature that
// only aliases get implicitly.
// eslint-disable-next-line ts/consistent-type-definitions
export type SourceInspectorLoaderOptions = {
  root: string;
  include: SerializedFilter[];
  exclude: SerializedFilter[];
  attribute: string;
};

/** The part of the webpack loader context that Turbopack provides and this loader uses. */
export interface LoaderContext {
  resourcePath: string;
  getOptions: () => SourceInspectorLoaderOptions;
}

/** Turbopack loader that adds the source locations before the JSX is compiled away. */
export default function sourceInspectorLoader(this: LoaderContext, code: string): string {
  if (toPosix(this.resourcePath).includes('/node_modules/')) return code;

  const { attribute, exclude, include, root } = this.getOptions();
  return (
    instrumentFile(code, this.resourcePath, {
      root,
      include: deserializeFilters(include),
      exclude: deserializeFilters(exclude),
      attribute,
    }) ?? code
  );
}
