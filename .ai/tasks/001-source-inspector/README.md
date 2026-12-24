# Source inspector

Click an element in the running app to open its JSX source in the editor. Package: [packages/source-inspector](../../../packages/source-inspector/README.md).

## Tasks

| Task | Depends on | Status |
| --- | --- | --- |
| [rename-and-next-adapter](001-rename-and-next-adapter.md) | none | done |
| [monorepo-root](002-monorepo-root.md) | [rename-and-next-adapter](001-rename-and-next-adapter.md) | done |

## Decisions

- **Renamed to `@pixpilot/source-inspector`, with `/vite` and `/next` entries** (2026-12-16, user): breaking; the user updates the consumer repos.
- **Sibling packages of a monorepo are reached through an explicit `root` option** (2026-12-24, user), set once per app; the default stays the app folder.
- **Next mounts the client from a dev-only `<SourceInspector />` in the root layout** (2026-12-16, user).
