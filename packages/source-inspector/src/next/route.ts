import type { EditorOption } from '../types.ts';
import { openInEditor } from '../open-in-editor.ts';
import { resolveEditorOption } from '../options.ts';
import { readSharedRoot } from './shared-root.ts';

const forbidden = 403;
const notFound = 404;
const methodNotAllowed = 405;

export interface OpenRouteOptions {
  /**
   * Editor to open files in. Defaults to `$SOURCE_INSPECTOR_EDITOR`, then `$EDITOR`,
   * then `'code'`.
   */
  editor?: EditorOption;
  /** Log editor activity to the Next terminal. @default false */
  verbose?: boolean;
}

/** Builds the `POST` handler that opens a file of the app in the editor. */
export function createOpenRoute(
  options: OpenRouteOptions = {},
): (request: Request) => Response {
  return (request) => {
    // Next inlines the global `process.env.NODE_ENV`, not an import of `node:process`, and
    // drops everything below from a production build.
    // eslint-disable-next-line node/prefer-global/process
    if (process.env.NODE_ENV !== 'development') {
      return new Response(null, { status: notFound });
    }

    if (request.method !== 'POST') {
      return new Response(null, { status: methodNotAllowed });
    }

    // Any website can post to localhost; only the app itself may open files.
    const site = request.headers.get('sec-fetch-site');
    if (site !== null && site !== 'same-origin') {
      return new Response(null, { status: forbidden });
    }

    const status = openInEditor(new URL(request.url).searchParams, {
      // eslint-disable-next-line node/prefer-global/process
      root: readSharedRoot() ?? process.cwd(),
      editor: resolveEditorOption(options.editor),
      verbose: options.verbose ?? false,
    });
    return new Response(null, { status });
  };
}

export const POST = createOpenRoute();
