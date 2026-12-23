import type { SourceInspectorLoaderOptions } from '../../src/next/loader.ts';
import { describe, expect, it } from 'vitest';
import { serializeFilters } from '../../src/next/filters.ts';
import sourceInspectorLoader from '../../src/next/loader.ts';

const root = '/project';
const component = 'export const App = () => <div>hi</div>;';

function load(
  resourcePath: string,
  options: Partial<SourceInspectorLoaderOptions> = {},
): string {
  return sourceInspectorLoader.call(
    {
      resourcePath,
      getOptions: () => ({
        root,
        include: [''],
        exclude: [],
        attribute: 'data-source-inspector-file',
        ...options,
      }),
    },
    component,
  );
}

describe('sourceInspectorLoader', () => {
  it('instruments a file under the root', () => {
    expect(load(`${root}/app/page.tsx`)).toContain(
      'data-source-inspector-file="app/page.tsx:1:26"',
    );
  });

  it('leaves files outside the root untouched', () => {
    expect(load('/elsewhere/app/page.tsx')).toBe(component);
  });

  it('leaves node_modules untouched', () => {
    expect(load(`${root}/node_modules/kit/Button.tsx`)).toBe(component);
  });

  it('applies the include and exclude filters, regular expressions included', () => {
    const filters = {
      include: serializeFilters(['app']),
      exclude: serializeFilters([/\.stories\./u]),
    };

    expect(load(`${root}/app/page.tsx`, filters)).not.toBe(component);
    expect(load(`${root}/lib/Card.tsx`, filters)).toBe(component);
    expect(load(`${root}/app/Card.stories.tsx`, filters)).toBe(component);
  });

  it('returns a file without JSX as it is', () => {
    const code = 'export const answer = 42;';
    const context = {
      resourcePath: `${root}/app/answer.tsx`,
      getOptions: () => ({ root, include: [''], exclude: [], attribute: 'data-loc' }),
    };

    expect(sourceInspectorLoader.call(context, code)).toBe(code);
  });
});
