# Source inspector

Click an element in the running app to open its JSX source in the editor. Package: [packages/vite-plugin-source-inspector](../../../packages/vite-plugin-source-inspector/README.md).

## Tasks

| Task | Depends on | Status |
| --- | --- | --- |
| [rename-and-next-adapter](001-rename-and-next-adapter.md) | none | todo |

## Decisions

- **Renamed to `@pixpilot/source-inspector`, with `/vite` and `/next` entries** (2026-12-16, user): breaking; the user updates the consumer repos.
- **Next mounts the client from a dev-only `<SourceInspector />` in the root layout** (2026-12-16, user).
