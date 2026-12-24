/**
 * `next dev` loads the config and runs the open route in one process, so the root set in
 * `withSourceInspector` reaches the route without being configured twice. Not kept in
 * `process.env`: Next resets that when a `.env` file changes.
 */
const key = Symbol.for('@pixpilot/source-inspector:root');

type SharedGlobal = typeof globalThis & { [key]?: string };

export function shareRoot(root: string): void {
  (globalThis as SharedGlobal)[key] = root;
}

export function readSharedRoot(): string | undefined {
  return (globalThis as SharedGlobal)[key];
}
