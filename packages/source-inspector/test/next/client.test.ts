// @vitest-environment jsdom
import type { Root } from 'react-dom/client';
import type { SourceInspectorProps } from '../../src/next/client.ts';
import { act, createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SourceInspector } from '../../src/next/client.ts';

const uiSelector = '[data-source-inspector-ui]';
const controlSelector = '[data-source-inspector-ui="control"]';

describe('<SourceInspector />', () => {
  let container: HTMLElement;
  let root: Root;

  function render(props: SourceInspectorProps = {}): void {
    act(() => {
      root.render(createElement(StrictMode, null, createElement(SourceInspector, props)));
    });
  }

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubEnv('NODE_ENV', 'development');
    sessionStorage.clear();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('mounts one inspector in development, Strict Mode included, and renders nothing', () => {
    render();

    expect(document.querySelectorAll(controlSelector)).toHaveLength(1);
    expect(container.innerHTML).toBe('');
  });

  it('mounts nothing in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    render();

    expect(document.querySelector(uiSelector)).toBeNull();
  });

  it('removes its UI on unmount', () => {
    render();
    act(() => {
      root.render(null);
    });

    expect(document.querySelector(uiSelector)).toBeNull();
  });

  it('only remounts when an option changes', () => {
    render({ toggleButton: { label: 'Locate' } });
    const control = document.querySelector(controlSelector);

    render({ toggleButton: { label: 'Locate' } });
    expect(document.querySelector(controlSelector)).toBe(control);

    render({ toggleButton: { label: 'Find' } });
    expect(document.querySelector(controlSelector)?.getAttribute('title')).toBe(
      'Find: off',
    );
  });

  it('posts a clicked location to the open route', () => {
    const fetchMock = vi.fn(async () => Promise.resolve(new Response()));
    vi.stubGlobal('fetch', fetchMock);
    render({ defaultEnabled: true });
    container.setAttribute('data-source-inspector-file', 'app/page.tsx:3:5');
    container.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/source-inspector/open?file=app%2Fpage.tsx&line=3&column=5',
      { method: 'POST' },
    );
  });
});
