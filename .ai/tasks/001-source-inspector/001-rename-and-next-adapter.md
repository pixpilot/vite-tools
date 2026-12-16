# Rename to `@pixpilot/source-inspector` and add a Next.js adapter

**Feature: [source-inspector](README.md)** · Status: todo · Depends on: none

**Docs:** [package README](../../../packages/vite-plugin-source-inspector/README.md)

## Goal

The source inspector works in a Next.js 16 app (Turbopack dev) as well as in Vite: in `next dev`, Alt+Shift+click (or the toggle button) on an element opens its JSX source in the editor. The package is renamed to `@pixpilot/source-inspector`, with one entry per bundler.

## Decisions

- **Full rename, breaking** (2026-12-16, user): `@pixpilot/vite-plugin-source-inspector` becomes `@pixpilot/source-inspector`, with `/vite` and `/next` entries. The user updates the consumer repos themselves (see [Consumers to update](#consumers-to-update)).
- **Next mounts the client from a dev-only `<SourceInspector />` in the root layout** (2026-12-16, user), not `instrumentation-client.ts`: mounting in `useEffect` avoids hydration mismatches.

## What carries over, what Next needs

| Part today | In Next |
| --- | --- |
| `instrument()` ([instrument.ts](../../../packages/vite-plugin-source-inspector/src/instrument.ts)) | Reused unchanged, called from a Turbopack loader |
| `createInspector()` ([client/runtime.ts](../../../packages/vite-plugin-source-inspector/src/client/runtime.ts)) | Reused unchanged, called from `<SourceInspector />` |
| `/open` middleware (`configureServer` in [plugin.ts](../../../packages/vite-plugin-source-inspector/src/plugin.ts)) | A dev-only route handler, same origin |
| Client injection (`transformIndexHtml`) | `<SourceInspector />` in the root layout |

## Steps

1. **Spike first:** register a loader under `turbopack.rules['*.tsx']` in a Next 16 app and confirm it receives JSX source, before SWC compiles JSX away. If it does not, stop and report.
2. **Rename:** folder `packages/vite-plugin-source-inspector` → `packages/source-inspector`; `name` → `@pixpilot/source-inspector`; update `homepage`/`repository.directory`, `description`, `keywords`, the root [README.md](../../../README.md) package list and the package README. Add a major changeset.
3. **Split the core out of [plugin.ts](../../../packages/vite-plugin-source-inspector/src/plugin.ts):** move the `/open` request handling (root check, `shellUnsafePattern` refusal on Windows, `buildSpawnPlan` + `spawn`) into a bundler-free function that both adapters call. Keep option resolution in [options.ts](../../../packages/vite-plugin-source-inspector/src/options.ts) shared.
4. **`/vite` entry:** today's `sourceInspectorPlugin`, same options and behaviour.
5. **`/next` entries:**
   - `withSourceInspector(nextConfig, options)`: in development only, adds the `turbopack.rules` entry for `*.tsx`/`*.jsx` pointing at the loader. Loader options must be plain values, so pass the root (`process.cwd()` at config time) as a string. `include`/`exclude` regexes cannot cross as loader options: accept strings only for Next, or serialise them. In production it returns the config unchanged.
   - Loader: runs `instrument()` on files under the root that match `include`/`exclude`; leaves `node_modules` and everything else untouched.
   - Route handler (`POST`) for the open request. It must return 404 unless `NODE_ENV === 'development'`, and apply the same checks as the Vite middleware. Next treats `_`-prefixed folders as private, so the default `/__source-inspector/open` path cannot be an `app/` folder as is: pick a path that routes (or a rewrite in `withSourceInspector`) and make the client's `openUrl` default to it, same origin.
   - `<SourceInspector />` (`'use client'`): renders `null`; in development, calls `createInspector()` in `useEffect` and calls the returned cleanup on unmount (React Strict Mode mounts twice). Takes the client options (`hotkey`, `toggleButton`, `highlight`, `defaultEnabled`, `persist`, …) as props.
6. **Peers:** `typescript` stays required; `vite`, `next` and `react` become optional peers (`peerDependenciesMeta`).
7. **Fragments:** `instrument()` must skip `<Fragment>` and `<React.Fragment>` tags: React warns on any prop but `key`/`children` there. The bug exists in the Vite version too.
8. **Docs:** the README shows Vite and Next setup side by side, including the three Next files (config wrap, route, layout component).

Webpack (`next dev --webpack`) is out of scope unless the same loader works there for free.

## Acceptance criteria

- [ ] A Next 16 app with `withSourceInspector`, the route and `<SourceInspector />`: Alt+Shift+click on an element in a server component and in a client component opens the right file, line and column in VS Code.
- [ ] `next build` output has no `data-source-inspector-file` attribute, no inspector client and an open route that answers 404.
- [ ] No hydration warning and no CSP error in the browser console in `next dev`.
- [ ] The `/vite` entry behaves as today: existing tests pass after moving.
- [ ] New tests: loader (instruments in-root files, skips others), route (rejects non-POST, paths outside the root, shell metacharacters on Windows, anything in production), component (mounts in dev, nothing in production, cleanup removes the UI), `instrument()` skips fragments.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

## Consumers to update

After `@pixpilot/source-inspector` is published (the user does these):

- **npm:** `npm deprecate @pixpilot/vite-plugin-source-inspector "Renamed to @pixpilot/source-inspector"`.
- **stackforge**
  - Rename: `pnpm-workspace.yaml` (`chrome` catalog), `templates/apps/chrome-extension/apps/chrome-extension/package.json`, and `vite.config.ts` (import from `@pixpilot/source-inspector/vite`).
  - Adopt in `templates/apps/nextjs-cloudflare/apps/web`: add the dependency (`next` catalog), wrap `next.config.ts`, add the route file and `<SourceInspector />` in the root layout. Check `createSecurityHeaders({ isDev })` allows the same-origin request.
  - Update its app map and docs.
- **roleclick:** rename in `pnpm-workspace.yaml`, `apps/chrome-extension/package.json` and `apps/chrome-extension/vite.config.ts`. Optional: adopt in `apps/web`.
- **ai-social-marketing:** rename in `pnpm-workspace.yaml` and `apps/chrome-extension/package.json`. Its `vite.config.ts` never imports the plugin, so dropping the dependency is the alternative. Optional: adopt in `apps/web`.
- **web-scraper:** the same as ai-social-marketing.
