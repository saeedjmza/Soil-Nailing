# Contributing to AASHTO & FHWA Soil Nail Design Suite

Thank you for your interest in contributing to **AASHTO & FHWA Soil Nail Design Suite** (`SoilNailDesignSuite`), an open-source engineering application for geotechnical and civil engineers.

All contributors are expected to uphold a respectful, constructive technical environment as outlined in [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).

---

## Ways to Contribute

1. **Reporting Software Bugs:** UI defects, PDF/print rendering issues, `.snda` serialization bugs, or Windows/Android build failures via the **Bug Report** issue template.
2. **Reporting Engineering Calculation Discrepancies:** Formula errors, unit conversion mismatches, resistance/load factor questions, or deviations from AASHTO LRFD / FHWA-NHI-14-007 via the dedicated **Engineering Calculation Discrepancy** issue template.
3. **Executing Benchmark Verification Cases:** Running documented validation comparisons using the templates in [`validation/`](./validation/README.md) and submitting reproducible results.
4. **Suggesting Features:** New geotechnical limit states, seismic/groundwater modeling, ACI/AASHTO headed-stud concrete breakout checks, or UX improvements via the **Feature Request** issue template.
5. **Improving Documentation & Translations:** Refining English (`docs/en/`) and Persian (`docs/fa/`) technical accuracy, terminology alignment, or user guides.
6. **Submitting Code Changes (Pull Requests):** Clean, well-tested TypeScript/React improvements.

---

## Development Setup

```bash
git clone https://github.com/saeedjmza/Soil-Nailing.git
cd Soil-Nailing
npm install
npm run dev
```

Before opening a Pull Request, verify that TypeScript type-checking and production builds pass without errors:

```bash
npm run lint
npm run build
```

---

## Code Style & Repository Expectations

- **Language & Typing:** Write strict TypeScript (`.ts` / `.tsx`) and keep engineering types cleanly defined in `src/types/nailing.ts`.
- **Styling:** Use Tailwind CSS utility classes (`src/index.css`) and avoid introducing inline CSS hacks or separate custom CSS stylesheets unless strictly required for print media.
- **Bilingual Support:** Any UI label, validation warning, guidance text, or documentation added to user-facing screens **must** be updated in both English (`en`) and Persian (`fa`, with appropriate RTL support).
- **Units & Symbols:** Explicitly label engineering units in code comments, types, and UI controls (`kN`, `m`, `mm`, `cm`, `MPa`, `kPa`, `kN/m³`, `Ω·cm`, `ppm`, `degrees`). Never silently convert units without documenting the conversion factor.
- **Packaging Integrity:** Do not break `vite.singlefile.config.ts`, `scripts/pack-assets.cjs`, or `portableStorage.ts` desktop persistence behavior when modifying frontend state or Vite configuration.

---

## Mandatory Engineering Verification Requirements

Changes affecting **`src/utils/calculations.ts`** or **`src/constants/standardsData.ts`** are safety-critical engineering changes and must meet all of the following rules before review:

1. **Standard Clause Traceability:** Cite the exact governing clause, edition, or reference equation (e.g., *AASHTO LRFD 9th Ed. 2020 §11.12.6.2.2*, *FHWA-NHI-14-007 Eq. 5.1*, etc.) in code comments and in the PR description.
2. **Explicit Assumptions:** State any simplifying assumptions, unit conversions, boundary clamping, or unmodeled limit states both in code comments and in `docs/en/calculation-method.md`, `docs/en/limitations.md`, and their Persian counterparts (`docs/fa/`).
3. **Independent Verification Evidence:** Attach at least one worked hand calculation or spreadsheet cross-check comparing **input values → intermediate quantities → final outputs** (e.g., `T0`, `factoredLoad`, `factoredResistance`, `CDR`/`DCR`, `pass/fail`) with tolerance noted.
4. **No Fabricated Claims:** Never report a standard check as verified unless the comparison has actually been executed and is reproducible.

---

## Testing Requirements

- Run `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) cleanly before submitting any PR.
- If adding automated unit tests (e.g., Vitest) for calculation routines or `.snda` file parsing, include clear test fixtures and run commands in your PR description.
- When modifying Windows portable packaging (`scripts/SoilNailLauncher.cs` or `build-portable-exe.bat`), verify `npm run pack:assets` succeeds cleanly.

---

## Pull Request Process

1. Fork the repository and create a descriptive branch (`fix/bearing-plate-units`, `docs/validation-example-1`, `feat/headed-stud-breakout`).
2. Keep PRs focused on a single topic (avoid mixing formatting-only rewrites with calculation logic changes).
3. Fill out `.github/PULL_REQUEST_TEMPLATE.md` completely, especially the Engineering Impact & Verification checklist.
