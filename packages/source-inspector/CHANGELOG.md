# @pixpilot/source-inspector

## 2.0.0

### Major Changes

- rename package and add Next.js adapter

### Minor Changes

- add `root` option for monorepos
- - Add a `root` option to `sourceInspectorPlugin` and `withSourceInspector`, to inspect the other packages of a monorepo.
  - Open files whose path contains parentheses on Windows, such as Next route groups.

## 1.0.0

### Major Changes

- rename package and add Next.js adapter
- 5eb4244: Rename `@pixpilot/vite-plugin-source-inspector` to `@pixpilot/source-inspector` and add Next.js support.

  - **Breaking:** import the Vite plugin from `@pixpilot/source-inspector/vite`. Its options are unchanged.
  - Add a Next.js 16 (Turbopack) adapter: `withSourceInspector` from `/next`, the open route from `/next/route` and `<SourceInspector />` from `/next/client`.
  - Skip `<Fragment>` and `<React.Fragment>`, which made React warn about an invalid prop.
  - Keep every source line in place, so stack traces and breakpoints point at the right line.

## 0.3.1

### Patch Changes

- change `typescript` to a peer dependency
- 98863cb: Make `typescript` a peer dependency (`^5.0.0 || ^6.0.0`) instead of a direct dependency, so the plugin uses the host project's compiler rather than installing a second copy.

## 0.3.0

### Minor Changes

- implement buildSpawnPlan for editor launching

## 0.2.0

### Minor Changes

- add browser runtime as a separate entry

### Patch Changes

- 12a0a6e: Ship the browser runtime in the published package. The build only emitted `src/index.ts`,
  so `dist` never contained `client/runtime.js` and the dev server threw
  `could not locate the browser runtime next to the plugin` on the first client request.
  It now builds as its own entry alongside the plugin.

## 0.1.1

### Patch Changes

- 7d2872b: new release

## 0.1.0

### Minor Changes

- add vite-plugin-source-inspector package and remove example-package
