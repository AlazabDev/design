# ALAZAB Design Platform — interface architecture

The production workspace uses the official ALAZAB navy (#030957), accent
(#FFB900), and the locally hosted white company logo sourced from
https://alazab.com/w.png. Existing `adsk-*` Tailwind theme token names are
retained as a compatibility layer; the palette values and shared components
are centralized in `src/app/globals.css`.

- `src/app/layout.tsx`: authenticated workspace shell, account controls,
  data-source provenance, and guest layout.
- `PrimaryNav.tsx`: data-driven route groups, current route indicator,
  responsive menu and existing role-aware navigation. Server authorization
  remains authoritative.
- `Gate.tsx`: public setup and Autodesk sign-in presentation. The guest
  shell does not render authenticated navigation. Incomplete setup does not
  offer a sign-in link.
- `ui.tsx` and `ActionForm.tsx`: reusable cards, metrics, empty states,
  charts and action feedback. Tables and links retain their existing behavior.
- Portfolio overview shows an em dash for unavailable project and activity
  sources rather than representing unobserved values as measured zero counts.

No external fonts, scripts, chart packages or new runtime dependencies were
added. The official logo is bundled locally for the existing same-origin CSP.
No APS endpoints, database schema, auth rules, or deployment settings were
changed in the interface revision.

Check `npm run typecheck`, `npm test`, `npm run build`, and
`npm run test:server-smoke` before release. Validate actual Autodesk sign-in,
role assignments, and source synchronization in the deployment environment.
