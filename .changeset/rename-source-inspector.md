---
'@pixpilot/source-inspector': major
---

Rename `@pixpilot/vite-plugin-source-inspector` to `@pixpilot/source-inspector` and add Next.js support.

- **Breaking:** import the Vite plugin from `@pixpilot/source-inspector/vite`. Its options are unchanged.
- Add a Next.js 16 (Turbopack) adapter: `withSourceInspector` from `/next`, the open route from `/next/route` and `<SourceInspector />` from `/next/client`.
- Skip `<Fragment>` and `<React.Fragment>`, which made React warn about an invalid prop.
- Keep every source line in place, so stack traces and breakpoints point at the right line.
