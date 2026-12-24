import type { EditorCommand } from './types.ts';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import process from 'node:process';
import { buildSpawnPlan } from './editors.ts';
import { toRootRelative } from './paths.ts';

/** Parentheses are allowed: Next route groups use them, and `quoteForCmd` quotes them. */
const shellUnsafePattern = /["$&';<>`|]/u;
const noContent = 204;
const badRequest = 400;

export interface OpenContext {
  /** Files outside this directory are refused. */
  root: string;
  editor: EditorCommand;
  verbose: boolean;
}

/**
 * Handles an open request (`?file=&line=&column=`), whichever server received it, and
 * returns the HTTP status to answer with.
 */
export function openInEditor(params: URLSearchParams, context: OpenContext): number {
  const { editor, root, verbose } = context;
  const file = params.get('file');
  const line = Number(params.get('line'));
  const column = Number(params.get('column'));
  const resolvedFile = file === null ? '' : resolve(root, file);

  if (
    file === null ||
    toRootRelative(root, resolvedFile) === null ||
    !Number.isInteger(line) ||
    !Number.isInteger(column)
  ) {
    console.warn('[source-inspector] rejected editor request', { file, line, column });
    return badRequest;
  }

  // `.cmd` shims on Windows are only spawnable through a shell, which means the
  // arguments are re-parsed — refuse anything that could break out of them.
  if (process.platform === 'win32' && shellUnsafePattern.test(resolvedFile)) {
    console.warn(
      '[source-inspector] refusing to open a path with shell metacharacters',
      file,
    );
    return badRequest;
  }

  const plan = buildSpawnPlan(
    editor,
    { file: resolvedFile, line, column },
    process.platform,
  );
  if (verbose) {
    console.warn(
      '[source-inspector] opening editor',
      [plan.command, ...plan.args].join(' '),
    );
  }

  const child = spawn(plan.command, plan.args, {
    detached: true,
    stdio: 'ignore',
    windowsVerbatimArguments: plan.windowsVerbatimArguments,
  });
  child.on('error', (error) => {
    console.error(`[source-inspector] failed to launch "${editor.command}"`, error);
  });
  child.unref();

  return noContent;
}
