# FRET.IO Maritime v3 — Review Build

A redesigned, standalone maritime page for FRET.IO. The three-page structure is preserved: the navigation still links to `air.html` and `road.html`.

## Files

- `index.html` — compact maritime workspace, accessible form and result display.
- `maritime.css` — responsive visual design isolated from the older site.
- `maritime.js` — input validation, editable manifest, localStorage and transparent container assessment.

## Installation

1. **Back up** the original `index.html`.
2. Put all three files in the repository root. Replace `index.html` only after previewing and reviewing it.
3. Keep your existing `air.html` and `road.html` unchanged.
4. Open `index.html` or deploy via GitHub Pages. Google Fonts need internet; system fonts are used otherwise.

## Improvements

- Dimensions use an **explicit** m/cm/mm selector (never guess based on a numeric threshold).
- Manifest edits are **in place**: cancelling edits cannot delete existing cargo.
- User-provided item descriptions render via `textContent` rather than HTML injection.
- Data stays in the current browser in `localStorage` under `fretio.maritime.v2.manifest`.
- Selected container checks upright height, permitted horizontal rotation, individual length/width, and single-unit weight against nominal equipment dimensions/payload.
- Aggregate volume and weight produce a **lower bound**, not a validated container count.
- Shows distinct alerts for impossible individual fits, handling constraints and unknown commercial choices.
- Small-screen layout and keyboard-focus styles are included.

## Explicit limitations

This prototype is not a 3D packing engine. It does **not** verify door dimensions, corner posts, floor loads, axle weights, collective 3D placement, centre of gravity, lashing, or the actual carrier's specifications. Cargo orientation is limited to upright units with optional 90° floor rotation; no overturning. Non-stackable/fragile flags are recorded and warned about, not used for packing optimization. The LCL/FCL choice needs actual rate quotes and operational requirements. No customs or dangerous goods compliance is determined.

## Quick acceptance checks

1. Enter `120 × 80 × 100` with **cm**, 2 units at 250 kg each: expect **1.920 m³** and **500 kg**.
2. Edit that row, change to 3 units, cancel: original 2 units remains unchanged. Edit again and save: 3 units appear.
3. Try `12 × 2 × 2` in **metres** in a 20′: should report *individual footprint mismatch*, not reinterpret 12 as 12 cm.
4. Select a 40′ container for that 12 m item: dimension warning clears if other constraints permit.
5. Enter user-provided text such as `<img src=x onerror=alert(1)>` as item name: it should display literally, never execute.
6. Refresh: the manifest should remain; clear all should clear it.

## Future work

Extract a shared styles/JS foundation once the maritime UI and behavior are approved, then migrate air and road independently. Introduce real packing constraints, equipment selection, tariffs/rates and trade-rule services behind tested calculation modules.

## V3 refinements
- Optional packaging classification is separate from cargo name. Pallet descriptions are nominal footprint references, not automatic measured dimensions.
- Changing dimension units updates example placeholders; enter actual values in the selected unit.
- Missing fields are highlighted individually. Gross weight must be entered explicitly.
- Summary weight is shown in tonnes; the manifest and internal calculations retain kg.
- Existing browser manifest storage is retained. Older rows may show packaging unspecified.
