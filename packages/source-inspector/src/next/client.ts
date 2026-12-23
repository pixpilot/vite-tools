'use client';

import type { ReactElement } from 'react';
import type { ClientOptions } from '../client/types.ts';
import type { InspectorClientOptions } from '../types.ts';
import { createElement, useEffect } from 'react';
import { resolveClientOptions } from '../client/options.ts';
import { createInspector } from '../client/runtime.ts';

export interface SourceInspectorProps extends InspectorClientOptions {
  /**
   * URL of the open route. Set it when the route lives elsewhere or the app has a
   * `basePath`. @default '/api/source-inspector/open'
   */
  openUrl?: string;
}

function MountedInspector({
  openUrl = '/api/source-inspector/open',
  ...options
}: SourceInspectorProps): null {
  // A string, so the inspector is only remounted when an option really changes.
  const clientOptions = JSON.stringify(
    resolveClientOptions(options, { openUrl, storageKey: 'source-inspector:next' }),
  );

  useEffect(
    () => createInspector(JSON.parse(clientOptions) as ClientOptions),
    [clientOptions],
  );

  return null;
}

/** Mounts the inspector in `next dev`. Adds nothing to the page's own markup. */
export function SourceInspector(props: SourceInspectorProps): ReactElement | null {
  // Next inlines the global `process.env.NODE_ENV`, not an import of `node:process`, and
  // then drops the inspector from a production build.
  // eslint-disable-next-line node/prefer-global/process
  if (process.env.NODE_ENV !== 'development') return null;
  return createElement(MountedInspector, props);
}
