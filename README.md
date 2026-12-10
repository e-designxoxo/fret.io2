# FRET.IO V5 — Freight Studio

An alternate standalone maritime workspace, based on the V4 calculator. Design hypothesis: a focused workflow rail, warm neutral canvas, deep evergreen, persistent totals and separate cargo, manifest and equipment views improve concentration without losing navigation. No framework.

## Install
Back up your existing maritime files. Put index.html, maritime.css, maritime.js and interface.js in the repository root; retain the existing air.html and road.html. Open index.html. Existing maritime localStorage data is retained. The splash appears once per tab session, or is skipped for reduced motion.

## Changes
- Choose stages from left navigation or action buttons; edit returns to cargo entry.
- Alt+N, Alt+R, Alt+E navigate stages, subject to browser/OS shortcut conflicts.
- Explicit dimension units and current gross kg / summary t; no guessing.
- Route (optional) is report-only, not a quote lookup; it is not saved with cargo.
- Save status refers to local cargo persistence. Print/PDF uses the browser print dialog and includes manifest, estimate, totals and limitations. No external PDF service.
- Actual 3D packing, live prices, tracking, emissions, tariff and compliance data are not implemented. Equipment figures remain nominal, not carrier-verified; capacity is an aggregate lower bound, not a loading approval.

## Test
Run node test.cjs for calculator and manifest checks (mock DOM, not browser). Test portrait/mobile and desktop layout in the browser, keyboard tab order, skip intro, all stages, report printing, and localStorage persistence. Verify exact carrier equipment before operational use.

## User research
Ask three to five target users to enter a mixed manifest, correct an entry, identify the estimate limitation, and print a handoff report without coaching. Record completion, errors, time, and user comments. Compare against V4, not merely aesthetic preference. Accessibility is a design goal; WCAG 2.2 conformance is not certified.
