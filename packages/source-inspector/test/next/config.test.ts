import type { NextConfig } from 'next';
import { resolve } from 'node:path';
import process from 'node:process';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { withSourceInspector } from '../../src/next/index.ts';
import { readSharedRoot } from '../../src/next/shared-root.ts';

function inspectorRule(options: Record<string, unknown> = {}) {
  return {
    condition: { not: 'foreign' },
    loaders: [
      {
        loader: '@pixpilot/source-inspector/next/loader',
        options: {
          root: process.cwd(),
          include: [''],
          exclude: [],
          attribute: 'data-source-inspector-file',
          ...options,
        },
      },
    ],
  };
}

describe('withSourceInspector', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'development');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns the config unchanged outside development', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const config: NextConfig = { output: 'standalone' };

    expect(withSourceInspector(config)).toBe(config);
  });

  it('registers the loader for jsx and tsx files', () => {
    expect(withSourceInspector().turbopack?.rules).toStrictEqual({
      '*.jsx': [inspectorRule()],
      '*.tsx': [inspectorRule()],
    });
  });

  it('keeps the rest of the config and runs before existing rules', () => {
    const existing = { loaders: ['some-loader'] };
    const config = withSourceInspector({
      output: 'standalone',
      turbopack: { root: '/repo', rules: { '*.tsx': existing, '*.svg': existing } },
    });

    expect(config.output).toBe('standalone');
    expect(config.turbopack?.root).toBe('/repo');
    expect(config.turbopack?.rules?.['*.svg']).toBe(existing);
    expect(config.turbopack?.rules?.['*.tsx']).toStrictEqual([inspectorRule(), existing]);
  });

  it('resolves the root from the app folder and shares it with the open route', () => {
    const root = resolve(process.cwd(), '../..');

    expect(withSourceInspector({}, { root: '../..' }).turbopack?.rules).toStrictEqual({
      '*.jsx': [inspectorRule({ root })],
      '*.tsx': [inspectorRule({ root })],
    });
    expect(readSharedRoot()).toBe(root);
  });

  it('passes the options to the loader as plain values', () => {
    const { turbopack } = withSourceInspector(
      {},
      {
        include: ['app'],
        exclude: [/\.stories\./iu],
        extensions: ['.js'],
        attribute: 'data-loc',
      },
    );

    expect(turbopack?.rules).toStrictEqual({
      '*.js': [
        inspectorRule({
          include: ['app'],
          exclude: [{ source: '\\.stories\\.', flags: 'iu' }],
          attribute: 'data-loc',
        }),
      ],
    });
  });
});
