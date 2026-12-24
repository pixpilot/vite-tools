import { instrument } from './instrument.ts';
import { matchesFilter } from './options.ts';
import { toPosix, toRootRelative } from './paths.ts';

export interface InstrumentFileContext {
  root: string;
  include: (RegExp | string)[];
  exclude: (RegExp | string)[];
  attribute: string;
}

/**
 * Instruments a file if it sits under the root, outside `node_modules`, and passes the
 * filters. Returns `null` when the file has to be left as it is.
 */
export function instrumentFile(
  code: string,
  filePath: string,
  context: InstrumentFileContext,
): string | null {
  const relativePath = toRootRelative(context.root, filePath);
  if (
    relativePath === null ||
    toPosix(filePath).includes('/node_modules/') ||
    !matchesFilter(relativePath, context.include) ||
    matchesFilter(relativePath, context.exclude)
  ) {
    return null;
  }

  return instrument(code, {
    filePath: toPosix(filePath),
    relativePath,
    attribute: context.attribute,
  });
}
