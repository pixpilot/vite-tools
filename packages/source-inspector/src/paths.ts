import { isAbsolute, relative, sep } from 'node:path';

export function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

/** Returns the root-relative posix path, or `null` when the file sits outside the root. */
export function toRootRelative(root: string, filePath: string): string | null {
  const relativePath = relative(root, filePath);
  if (relativePath === '' || relativePath.startsWith('..') || isAbsolute(relativePath))
    return null;
  return relativePath.split(sep).join('/');
}
