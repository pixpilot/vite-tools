import type { ClientOptions } from './client/types.ts';
import type { EditorCommand, EditorOption, SourceInspectorOptions } from './types.ts';
import { resolve } from 'node:path';
import process from 'node:process';
import { defaultAttribute, resolveClientOptions } from './client/options.ts';
import { resolveEditor } from './editors.ts';

export const defaultExtensions = ['.jsx', '.tsx'];
export const defaultEndpoint = '/__source-inspector';
export const clientRoute = 'client.js';

export interface ResolveContext {
  root: string;
  port: number;
}

export interface ResolvedOptions {
  root: string;
  include: (RegExp | string)[];
  exclude: (RegExp | string)[];
  extensions: string[];
  attribute: string;
  endpoint: string;
  origin: string;
  editor: EditorCommand;
  verbose: boolean;
  clientUrl: string;
  injectClient: (htmlPath: string) => boolean;
  client: ClientOptions;
}

function readEnv(name: string): string | undefined {
  const value = process.env[name];
  return value === undefined || value === '' ? undefined : value;
}

/** The editor option, then `$SOURCE_INSPECTOR_EDITOR`, then `$EDITOR`, then VS Code. */
export function resolveEditorOption(editor: EditorOption | undefined): EditorCommand {
  return resolveEditor(
    editor ?? readEnv('SOURCE_INSPECTOR_EDITOR') ?? readEnv('EDITOR') ?? 'code',
  );
}

/** The root option, relative to the app folder unless absolute. Defaults to that folder. */
export function resolveRoot(appFolder: string, root: string | undefined): string {
  return root === undefined ? appFolder : resolve(appFolder, root);
}

function normalizePrefix(prefix: string): string {
  return prefix.replaceAll('\\', '/').replace(/^\.\//u, '').replace(/\/+$/u, '');
}

/** Strips a leading and trailing slash so `endpoint` can be written either way. */
function normalizeEndpoint(endpoint: string): string {
  const trimmed = endpoint.replaceAll(/^\/+|\/+$/gu, '');
  return trimmed === '' ? defaultEndpoint : `/${trimmed}`;
}

/**
 * Matches a root-relative posix path against the include/exclude filters. Strings are
 * path prefixes; regular expressions are tested against the whole relative path.
 */
export function matchesFilter(
  relativePath: string,
  filters: (RegExp | string)[],
): boolean {
  return filters.some((filter) => {
    if (typeof filter !== 'string') return filter.test(relativePath);
    const prefix = normalizePrefix(filter);
    return (
      prefix === '' || relativePath === prefix || relativePath.startsWith(`${prefix}/`)
    );
  });
}

function resolveInjectClient(
  injectClient: SourceInspectorOptions['injectClient'],
): (htmlPath: string) => boolean {
  if (injectClient === undefined || injectClient === true) return () => true;
  if (injectClient === false) return () => false;
  if (typeof injectClient === 'function') return injectClient;
  return (htmlPath) => injectClient.test(htmlPath);
}

export function resolveOptions(
  options: SourceInspectorOptions,
  context: ResolveContext,
): ResolvedOptions {
  const endpoint = normalizeEndpoint(options.endpoint ?? defaultEndpoint);
  const host = options.host ?? 'localhost';
  const origin = options.serverOrigin ?? `http://${host}:${options.port ?? context.port}`;
  const attribute = options.attribute ?? defaultAttribute;

  return {
    root: resolveRoot(context.root, options.root),
    // With a wider root the app's own `src` is no longer at the top of it.
    include: options.include ?? (options.root === undefined ? ['src'] : ['']),
    exclude: options.exclude ?? [],
    extensions: options.extensions ?? defaultExtensions,
    attribute,
    endpoint,
    origin,
    editor: resolveEditorOption(options.editor),
    verbose: options.verbose ?? false,
    clientUrl: `${endpoint}/${clientRoute}`,
    injectClient: resolveInjectClient(options.injectClient),
    client: resolveClientOptions(options, {
      openUrl: `${origin}${endpoint}/open`,
      storageKey: `source-inspector:${endpoint}`,
    }),
  };
}
