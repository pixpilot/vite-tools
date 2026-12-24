# @pixpilot/source-inspector

Click an element in the running app to open its JSX source in your editor. Works in
Vite and in Next.js 16 (Turbopack), in development only.

## Install

```sh
pnpm add -D @pixpilot/source-inspector
```

`typescript` (5.x or 6.x) is a peer dependency: JSX is parsed with your project's compiler
rather than a bundled one.

In a Next.js app, install it as a regular dependency (without `-D`) if you build with dev
dependencies left out: the layout and the route import it, although neither ships any of it.

## Setup

### Vite

```ts
// vite.config.ts
import { sourceInspectorPlugin } from '@pixpilot/source-inspector/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sourceInspectorPlugin()],
});
```

### Next.js

Three files: the config adds the source locations, the route opens the editor, and the
component adds the button and the shortcut to the page.

```ts
// next.config.ts
import { withSourceInspector } from '@pixpilot/source-inspector/next';

export default withSourceInspector({
  // your Next config
});
```

```ts
// app/api/source-inspector/open/route.ts
export { POST } from '@pixpilot/source-inspector/next/route';
```

```tsx
// app/layout.tsx
import { SourceInspector } from '@pixpilot/source-inspector/next/client';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <SourceInspector />
      </body>
    </html>
  );
}
```

`next build` output contains no source locations and no inspector, and the route answers 404.

## Use

Hold <kbd>Alt</kbd> + <kbd>Shift</kbd> and click an element. Or click the round **Inspect
source** button first, then the element; <kbd>Esc</kbd> leaves inspect mode.

## Monorepos

Only files in the app folder can be clicked by default. To reach the other packages of a
monorepo, set `root` to the repository, relative to the app folder:

```ts
// vite.config.ts
sourceInspectorPlugin({ root: '../..' });
```

```ts
// next.config.ts
export default withSourceInspector(nextConfig, { root: '../..' });
```

- This works for packages the app imports as source (`.tsx`). A package it imports as built
  output (`dist`) has no JSX left to point at.
- `include` and `exclude` are then relative to `root`, and `include` defaults to every file
  under it. `node_modules` is always skipped.
- The dev server may open any file under `root` in your editor.

## Options

Files open with the `code` command (VS Code) unless the `editor` option,
`SOURCE_INSPECTOR_EDITOR` or `EDITOR` names another editor.

### Vite options

Everything goes to the plugin:

```ts
sourceInspectorPlugin({
  editor: 'cursor',
  include: ['src'],
  hotkey: ['alt', 'shift'],
  toggleButton: { position: 'bottom-right' },
});
```

`.jsx` and `.tsx` files under `src` are instrumented by default, or under `root` when it is
set (see [Monorepos](#monorepos)). The plugin runs only while
serving; set `enabled: true` to run it elsewhere.

### Next.js options

The same options, split over the three files:

| File                                   | Options                                                                                                                      |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `withSourceInspector(config, options)` | `root`, `include`, `exclude`, `extensions`, `attribute`                                                                      |
| `createOpenRoute(options)`             | `editor`, `verbose`                                                                                                          |
| `<SourceInspector />`                  | `hotkey`, `toggleButton`, `highlight`, `defaultEnabled`, `persist`, `escapeToExit`, `exitAfterClick`, `attribute`, `openUrl` |

```ts
// app/api/source-inspector/open/route.ts, with another editor
import { createOpenRoute } from '@pixpilot/source-inspector/next/route';

export const POST = createOpenRoute({ editor: 'cursor' });
```

- `include` defaults to every file in the app folder, or under `root` when it is set.
- Set `openUrl` when the route lives at another path or the app has a `basePath`.
- A custom `attribute` has to be passed to both `withSourceInspector` and `<SourceInspector />`.
- `next dev --webpack` is not supported.
- If a proxy or middleware guards `/api`, let `/api/source-inspector/open` through in
  development.

## Upgrading from `@pixpilot/vite-plugin-source-inspector`

The package was renamed. Replace the dependency, and import the plugin from
`@pixpilot/source-inspector/vite`; its options are the same.
