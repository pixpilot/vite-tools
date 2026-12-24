# @pixpilot/source-inspector

Click an element in the running app to open its JSX source in your editor, at the right line.
For Vite and Next.js 16 (Turbopack), in development only.

- [Install](#install)
- [Set up Vite](#set-up-vite)
- [Set up Next.js](#set-up-nextjs)
- [How to use](#how-to-use)
- [Choose your editor](#choose-your-editor)
- [Monorepos](#monorepos)
- [Options](#options)
- [Troubleshooting](#troubleshooting)

## Install

```sh
pnpm add -D @pixpilot/source-inspector
```

- `typescript` 5 or 6 must be installed in your project: it is used to read the JSX.
- In a Next.js app, leave out `-D` if you build without dev dependencies: the layout and the
  route import the package, although neither ships any of it.

## Set up Vite

```ts
// vite.config.ts
import { sourceInspectorPlugin } from '@pixpilot/source-inspector/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), sourceInspectorPlugin()],
});
```

That is all: the button and the shortcut are added to your HTML pages by the plugin. Builds are
left alone.

## Set up Next.js

Three files:

1. Wrap the config, which adds the source locations to your JSX:

   ```ts
   // next.config.ts
   import { withSourceInspector } from '@pixpilot/source-inspector/next';

   export default withSourceInspector({
     // your Next config
   });
   ```

2. Add the route that opens the editor:

   ```ts
   // app/api/source-inspector/open/route.ts
   export { POST } from '@pixpilot/source-inspector/next/route';
   ```

3. Add the button and the shortcut to the root layout:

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

## How to use

Start the dev server and open the app, then either:

- **Shortcut:** hold <kbd>Alt</kbd> + <kbd>Shift</kbd> and click an element.
- **Button:** click the round button in the bottom-right corner, then click an element.
  <kbd>Esc</kbd> or the button leaves inspect mode.

While you point at an element, it is highlighted and labelled with its file, line and column.
The click opens that place in your editor and does not reach the app.

## Choose your editor

VS Code (`code`) is the default. To use another one, set an environment variable, which suits a
team where everyone has their own editor:

```sh
SOURCE_INSPECTOR_EDITOR=cursor
```

In Next.js it can go in `.env.local`. In Vite, set it in your shell or system: Vite does not pass
`.env` files on to plugins.

Or set it in code:

```ts
// Vite: vite.config.ts
sourceInspectorPlugin({ editor: 'cursor' });
```

```ts
// Next.js: app/api/source-inspector/open/route.ts
import { createOpenRoute } from '@pixpilot/source-inspector/next/route';

export const POST = createOpenRoute({ editor: 'cursor' });
```

- **Built in:** `atom`, `code`, `code-insiders`, `cursor`, `emacs`, `idea`, `phpstorm`,
  `pycharm`, `sublime`, `vscodium`, `webstorm`, `windsurf`, `zed`.
- **Any other name** is run as a VS Code style command: `<name> --goto file:line:column`.
- **Full control:** `{ command: 'my-editor', args: ['--line', '{line}', '{file}'] }`, with the
  placeholders `{file}`, `{line}` and `{column}`.
- **Order:** the `editor` option, then `SOURCE_INSPECTOR_EDITOR`, then `EDITOR`, then `code`.

## Monorepos

By default only files in the app folder can be opened. To reach the other packages, such as a
shared `packages/ui`, set `root` to the repository, relative to the app folder:

```ts
// Vite: apps/web/vite.config.ts
sourceInspectorPlugin({ root: '../..' });
```

```ts
// Next.js: apps/web/next.config.ts
export default withSourceInspector(nextConfig, { root: '../..' });
```

- It works for packages the app imports as source (`.tsx`). A package imported as built output
  (`dist`) has no JSX left to point at.
- `include` and `exclude` are then relative to `root`. `node_modules` is always skipped.
- The dev server may open any file under `root` in your editor.

## Options

All are optional. In Vite, pass them all to `sourceInspectorPlugin()`. In Next.js, the last
column says where each one goes.

### Which files

| Option       | Default                                                                | What it does                                                   | Next.js                                         |
| ------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------- |
| `root`       | the app folder                                                         | Folder whose files can be opened (see [Monorepos](#monorepos)) | `withSourceInspector`                           |
| `include`    | Vite: `['src']`, or every file once `root` is set. Next.js: every file | Path prefixes relative to `root`, or regular expressions       | `withSourceInspector`                           |
| `exclude`    | `[]`                                                                   | Same format; these files are skipped                           | `withSourceInspector`                           |
| `extensions` | `['.jsx', '.tsx']`                                                     | File extensions to handle                                      | `withSourceInspector`                           |
| `attribute`  | `'data-source-inspector-file'`                                         | DOM attribute that holds the location                          | `withSourceInspector` and `<SourceInspector />` |

### In the page

| Option           | Default            | What it does                                                                                 | Next.js               |
| ---------------- | ------------------ | -------------------------------------------------------------------------------------------- | --------------------- |
| `hotkey`         | `['alt', 'shift']` | Keys to hold while clicking (`alt`, `ctrl`, `meta`, `shift`); `false` turns the shortcut off | `<SourceInspector />` |
| `toggleButton`   | `true`             | `false` hides the button; `{ position, offset, label }` changes it                           | `<SourceInspector />` |
| `highlight`      | blue, with label   | `{ color, background, showLabel }` of the highlight                                          | `<SourceInspector />` |
| `defaultEnabled` | `false`            | Start in inspect mode                                                                        | `<SourceInspector />` |
| `persist`        | `true`             | Remember inspect mode across reloads in the same tab                                         | `<SourceInspector />` |
| `escapeToExit`   | `true`             | <kbd>Esc</kbd> leaves inspect mode                                                           | `<SourceInspector />` |
| `exitAfterClick` | `true`             | Leave inspect mode after opening a file                                                      | `<SourceInspector />` |
| `openUrl`        | the route above    | Next.js only: URL of the open route, if it lives elsewhere or the app has a `basePath`       | `<SourceInspector />` |

`toggleButton.position` is `top-left`, `top-right`, `center-left`, `center-right`, `bottom-left`,
`bottom-right`, or exact pixels such as `{ top: 80, left: 24 }`.

### Dev server

| Option         | Default                                   | What it does                                                                    | Next.js           |
| -------------- | ----------------------------------------- | ------------------------------------------------------------------------------- | ----------------- |
| `editor`       | [see above](#choose-your-editor)          | Editor to open files in                                                         | `createOpenRoute` |
| `verbose`      | `false`                                   | Log what the inspector does in the terminal                                     | `createOpenRoute` |
| `enabled`      | `true` in `vite serve`, `false` in builds | Force the plugin on or off                                                      | Vite only         |
| `injectClient` | `true`                                    | Which HTML pages get the inspector: `false`, a regular expression or a function | Vite only         |
| `endpoint`     | `'/__source-inspector'`                   | Base path of the plugin's dev server routes                                     | Vite only         |
| `host`, `port` | `'localhost'`, the Vite port              | Where the page reaches the dev server                                           | Vite only         |
| `serverOrigin` | from `host` and `port`                    | Full origin instead, such as `'http://dev.local:5173'`                          | Vite only         |

## Troubleshooting

- **The click does nothing, or the terminal says `failed to launch`:** the editor's command is
  probably not on your `PATH`. Run `code --version` to check. In VS Code on macOS, run **Shell Command: Install 'code' command in
  PATH** from the command palette.
- **It opens the file around a component, not the component itself:** the component is outside
  the app folder ([set `root`](#monorepos)) or comes from a built package.
- **Vite: nothing is highlighted:** your files are not under `src`; set `include`.
- **Next.js: the open request fails:** the route is missing or at another path (set `openUrl`),
  or a proxy or middleware guards `/api`; let `/api/source-inspector/open` through in development.
- **Next.js: nothing is highlighted with `next dev --webpack`:** only Turbopack is supported.

## Upgrading from `@pixpilot/vite-plugin-source-inspector`

The package was renamed. Replace the dependency and import the plugin from
`@pixpilot/source-inspector/vite`; its existing options are the same.
