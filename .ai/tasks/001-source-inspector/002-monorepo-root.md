# Inspect the other packages of a monorepo

**Feature: [source-inspector](README.md)** · Status: done · Depends on: [rename-and-next-adapter](001-rename-and-next-adapter.md)

**Docs:** [package README](../../../packages/source-inspector/README.md#monorepos)

## Goal

Clicking an element rendered by a sibling package (`packages/ui/src/button.tsx`) opens that file, in Vite and in Next.js.

## Design

- One new option, `root`, on `sourceInspectorPlugin` and `withSourceInspector`: relative to the app folder, default the app folder. It limits both what is instrumented and what may be opened.
- `include`/`exclude` are relative to `root`. In Vite, `include` defaults to `['src']` only while `root` is not set, else to everything under it.
- `node_modules` is always skipped, now in Vite too.
- Next: the route reads the root from a process-wide value set by `withSourceInspector` ([shared-root.ts](../../../packages/source-inspector/src/next/shared-root.ts)), so it is set once. Not in `process.env`, which Next resets when a `.env` file changes.

## Done when

- [x] `unit` Both adapters instrument a sibling package through `root`, and skip `node_modules`.
- [x] `unit` The Next route opens files under `root` and refuses anything above it.
- [x] `live` In a pnpm monorepo with a source-only `packages/ui`, Alt+Shift+click opens the right file and line for an element of the app and one of `packages/ui`, in `next dev` and in Vite.
- [x] `live` The Next route still knows the root after a `.env` file changes.
- [x] `live` `next build` output has no source locations.

## Open questions

- None.

## Report

**Changes beyond the task file**

- Windows refused files whose path has parentheses, so nothing in a Next route group (`app/(shop)/page.tsx`) opened. They are now allowed and quoted for `cmd.exe`; the other shell characters are still refused.

**Unverified**

- Checked on Windows with Next 16.5.3 and Vite 7.3.8 in a throwaway monorepo, with a stand-in editor command that logged its arguments.

**Risks before production**

- Vite's open route accepts requests from any website (the Chrome extensions need it), so with a wider `root` a page could make the editor open any file of the repository. It can only open files, not read them. Open (untracked): development only; next: an allowed-origins option if it matters.

**Needs you**

- Set `root` when updating the [consumers](001-rename-and-next-adapter.md#consumers-to-update).
