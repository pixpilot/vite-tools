import type { NextConfig } from 'next';
import type { SourceInspectorLoaderOptions } from './loader.ts';
import process from 'node:process';
import { defaultAttribute } from '../client/options.ts';
import { defaultExtensions } from '../options.ts';
import { serializeFilters } from './filters.ts';

export type { SourceInspectorProps } from './client.ts';
export type { OpenRouteOptions } from './route.ts';

export interface NextSourceInspectorOptions {
  /**
   * Only instrument files whose path matches. Strings are treated as path prefixes
   * relative to the app folder. Defaults to every file in the app folder.
   */
  include?: (RegExp | string)[];
  /** Skip files whose path matches. Strings are path prefixes relative to the app folder. */
  exclude?: (RegExp | string)[];
  /** File extensions to instrument. @default ['.jsx', '.tsx'] */
  extensions?: string[];
  /**
   * DOM attribute holding the source location. Pass the same value to
   * `<SourceInspector />`. @default 'data-source-inspector-file'
   */
  attribute?: string;
}

type TurbopackRules = NonNullable<NonNullable<NextConfig['turbopack']>['rules']>;
type TurbopackRule = TurbopackRules[string];

/** Resolved by Turbopack from the app, which has this package installed. */
const loader = '@pixpilot/source-inspector/next/loader';

function toRuleList(rule: TurbopackRule | undefined) {
  if (rule === undefined) return [];
  return Array.isArray(rule) ? rule : [rule];
}

/**
 * Adds the source locations to the app's JSX in `next dev` (Turbopack). Any other command
 * gets the config back unchanged.
 */
export function withSourceInspector(
  nextConfig: NextConfig = {},
  options: NextSourceInspectorOptions = {},
): NextConfig {
  if (process.env.NODE_ENV !== 'development') return nextConfig;

  const loaderOptions = {
    root: process.cwd(),
    include: serializeFilters(options.include ?? ['']),
    exclude: serializeFilters(options.exclude ?? []),
    attribute: options.attribute ?? defaultAttribute,
  } satisfies SourceInspectorLoaderOptions;

  const rules: TurbopackRules = { ...nextConfig.turbopack?.rules };
  for (const extension of options.extensions ?? defaultExtensions) {
    const glob = `*${extension}`;
    rules[glob] = [
      // Ahead of the app's own rules, which may compile the JSX away.
      { condition: { not: 'foreign' }, loaders: [{ loader, options: loaderOptions }] },
      ...toRuleList(rules[glob]),
    ];
  }

  return { ...nextConfig, turbopack: { ...nextConfig.turbopack, rules } };
}
