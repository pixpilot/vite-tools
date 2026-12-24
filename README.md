# Vite Tools

> A modern TypeScript monorepo managed with pnpm and TurboRepo.

## 🚀 Getting Started

### Development

Build all packages:

```sh
pnpm build
```

Run tests:

```sh
pnpm test
```

Lint and format:

```sh
pnpm lint
pnpm format
```

### Create a New Package

Generate a new package in the monorepo:

```sh
pnpm run gen:package
```

## 📦 Packages

### [source-inspector](./packages/source-inspector/README.md)

Click an element in the running app to open its JSX source in your editor. For Vite and Next.js.


## 💡 How to Use

### source-inspector

1. Install it in your app:

   ```sh
   pnpm add -D @pixpilot/source-inspector
   ```

2. Add it to your Vite config:

   ```ts
   // vite.config.ts
   import { sourceInspectorPlugin } from '@pixpilot/source-inspector/vite';
   import { defineConfig } from 'vite';

   export default defineConfig({
     plugins: [sourceInspectorPlugin()],
   });
   ```

   Using Next.js? Follow the [three-file setup](./packages/source-inspector/README.md#set-up-nextjs).

3. Start the dev server, hold <kbd>Alt</kbd> + <kbd>Shift</kbd> and click any element. Its
   source opens in your editor (VS Code by default).

In a monorepo, set `root: '../..'` to open files of your other packages too. See the
[package README](./packages/source-inspector/README.md) for monorepos, other editors and all
options.

## 🚢 Releases

This project uses [Changesets](https://github.com/changesets/changesets) for version management and publishing.

## 📄 License

[MIT](LICENSE)
