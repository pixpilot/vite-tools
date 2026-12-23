import type { ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import type { ResolvedOptions } from '../options.ts';
import type { SourceInspectorOptions } from '../types.ts';
import { existsSync, readFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { instrumentFile } from '../instrument-file.ts';
import { openInEditor } from '../open-in-editor.ts';
import { resolveOptions } from '../options.ts';
import { toPosix } from '../paths.ts';

const defaultVitePort = 5173;
const noContent = 204;

/** Source layout first, then the layout of a bundled `dist`. */
const clientCandidates = ['../client/runtime.ts', './client/runtime.js'];

/** Ids arrive with Vite's `?import`/`?t=` suffixes attached. */
function stripQuery(id: string): string {
  return id.split('?', 1)[0] ?? '';
}

function isClientRequest(options: ResolvedOptions | undefined, id: string): boolean {
  return options !== undefined && stripQuery(id) === options.clientUrl;
}

function readClientSource(): { code: string; isTypeScript: boolean } {
  for (const candidate of clientCandidates) {
    const path = fileURLToPath(new URL(candidate, import.meta.url));
    if (existsSync(path)) {
      return { code: readFileSync(path, 'utf8'), isTypeScript: path.endsWith('.ts') };
    }
  }

  throw new Error(
    '[source-inspector] could not locate the browser runtime next to the plugin',
  );
}

/** Compiles the runtime and appends the bootstrap call carrying the resolved options. */
function buildClientBundle(options: ResolvedOptions): string {
  const source = readClientSource();
  const code = source.isTypeScript
    ? ts.transpileModule(source.code, {
        fileName: 'runtime.ts',
        compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
      }).outputText
    : source.code;

  return `${code}\ncreateInspector(${JSON.stringify(options.client)});\n`;
}

function allowCors(response: ServerResponse): void {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
}

export function sourceInspectorPlugin(userOptions: SourceInspectorOptions = {}): Plugin {
  let root = process.cwd();
  let options: ResolvedOptions | undefined;

  const log = (message: string, detail?: unknown) => {
    if (options?.verbose !== true) return;
    console.warn(`[source-inspector] ${message}`, detail ?? '');
  };

  return {
    name: 'source-inspector',
    // `@vitejs/plugin-react` and friends compile JSX away in a `pre` transform, so the
    // instrumentation has to run before them to still see any JSX.
    enforce: 'pre',
    apply: (_config, env) => userOptions.enabled ?? env.command === 'serve',

    configResolved(config) {
      root = config.root;
      options = resolveOptions(userOptions, {
        root: config.root,
        port: config.server.port ?? defaultVitePort,
      });
      log('enabled', { root, origin: options.origin, editor: options.editor });
    },

    // The client is a module like any other rather than a middleware response, so Vite
    // can resolve the injected <script src> when it pre-transforms the HTML.
    resolveId(id) {
      return isClientRequest(options, id) ? options?.clientUrl : null;
    },

    load(id) {
      if (options === undefined || !isClientRequest(options, id)) return null;
      // Rebuilt per request so edits to the runtime show up on the next page load
      // instead of needing a dev-server restart.
      return buildClientBundle(options);
    },

    configureServer(server) {
      const resolved = options;
      if (resolved === undefined) return;

      server.middlewares.use(`${resolved.endpoint}/open`, (request, response, next) => {
        if (request.method === 'OPTIONS') {
          allowCors(response);
          response.statusCode = noContent;
          response.end();
          return;
        }

        if (request.method !== 'POST') {
          next();
          return;
        }

        const { searchParams } = new URL(request.url ?? '', resolved.origin);
        const status = openInEditor(searchParams, {
          root,
          editor: resolved.editor,
          verbose: resolved.verbose,
        });
        if (status === noContent) allowCors(response);
        response.statusCode = status;
        response.end();
      });
    },

    // Runs before Vite's own HTML pipeline so the tag is resolved like an authored one.
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        if (options === undefined || !options.injectClient(toPosix(context.filename))) {
          return html;
        }

        return {
          html,
          tags: [
            {
              tag: 'script',
              attrs: { type: 'module', src: options.clientUrl },
              injectTo: 'body',
            },
          ],
        };
      },
    },

    transform(code, id) {
      if (options === undefined) return null;

      const filePath = toPosix(stripQuery(id));
      if (!options.extensions.some((extension) => filePath.endsWith(extension)))
        return null;

      const instrumented = instrumentFile(code, filePath, { ...options, root });
      if (instrumented === null) return null;

      log('instrumented', filePath);
      return { code: instrumented, map: null };
    },
  };
}
