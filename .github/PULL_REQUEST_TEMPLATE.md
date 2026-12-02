## Summary

<!-- Describe what this Pull Request changes and why. -->

## Change Category

- [ ] Documentation / Translation (`README*`, `docs/`, `validation/`)
- [ ] UI / UX / CAD / Report Export (`src/components/`)
- [ ] Engineering Calculations / Reference Tables (`src/utils/calculations.ts`, `src/constants/standardsData.ts`)
- [ ] Packaging / Build Scripts (`build-*.bat`, `scripts/`, `.github/`)
- [ ] Bug Fix (non-calculation)

## Checks Completed

- [ ] `npm run lint` (`tsc --noEmit`) passed with zero errors
- [ ] `npm run build` (`vite build`) passed with zero errors
- [ ] User-facing changes support both English (`en` LTR) and Persian (`fa` RTL)

## Engineering Impact & Verification (Required if modifying `calculations.ts` or `standardsData.ts`)

- [ ] No changes made to engineering formulas (`src/utils/calculations.ts`) or standard tables
- [ ] **If formulas/tables changed:** Exact AASHTO LRFD / FHWA-NHI-14-007 clause cited in PR and code comments
- [ ] **If formulas/tables changed:** Independent hand calculation or spreadsheet comparison attached (inputs, units, expected vs. observed)
- [ ] Relevant documentation updated (`docs/en/calculation-method.md`, `docs/fa/calculation-method.md`, `limitations.md`)

### Notes / Benchmark Evidence

<!-- Attach worked calculation comparisons, screenshots, or build verification output here. -->
