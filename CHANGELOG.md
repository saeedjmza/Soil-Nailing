# Changelog

All notable changes to **AASHTO & FHWA Soil Nail Design Suite** (`SoilNailDesignSuite`) will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- `LICENSE` adopting **Apache License, Version 2.0 (`Apache-2.0`)** and license display inside `AboutModal.tsx`.
- Bilingual open-source repository documentation (`README.md`, `README_FA.md`, `docs/en/*`, `docs/fa/*`).
- Community contribution guidelines (`CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`), citation metadata (`CITATION.cff`), and GitHub Issue / Pull Request templates (including a dedicated geotechnical calculation discrepancy report template).
- Reproducible engineering verification framework templates under `validation/` (pending execution of independent benchmark tests).

## [1.0] - Date Requires Confirmation

> **Note:** Version `1.0` is verified in application metadata (`src/components/AboutModal.tsx`, `src/components/DeveloperProfileSection.tsx`, `src/utils/sndaFile.ts`, and `electron-builder.json` `1.0.0`; note that `package.json` still lists placeholder `"version": "0.0.0"`). Exact public release date has not yet been assigned.

### Verified Implemented Capabilities
- Bilingual React 19 + TypeScript + Tailwind CSS v4 user interface (`fa` RTL / `en` LTR) with undo/redo history, zoom controls, fullscreen mode, and keyboard shortcuts (`Ctrl+S`, `Ctrl+O`, `Ctrl+Z`, `Ctrl+Y`).
- Preliminary soil nail sizing module (`calculatePreliminaryNailingEstimate` in `src/utils/calculations.ts`) with Coulomb/Rankine $K_a$ ($\delta=0$), active soil pressure, FHWA Section 5.2 preliminary $T_{\max}$ estimation, and length/spacing checks.
- LRFD and structural component check modules:
  - Nail head force $T_0$ via Clouterre formula (`calculateNailHeadTension`)
  - Tendon tensile capacity (`calculateTendonCapacity`, AASHTO LRFD 11.12.6.1)
  - Grout-ground pullout capacity & AASHTO presumptive bond strength lookup (`calculatePulloutCapacity`, AASHTO LRFD 11.12.5.2)
  - Nail-head bearing plate shotcrete bearing and ASD cantilever bending check (`calculateBearingPlate`)
  - Temporary and permanent facing flexure (`calculateFacingFlexure`), punching shear (`calculateFacingPunching`), and permanent headed-stud tension (`calculateHeadedStuds`, AASHTO LRFD 11.12.6.2)
  - Soil electrochemical corrosiveness classification and Class A / Class B corrosion protection checks (`evaluateCorrosionProtection`, AASHTO LRFD 11.12.8 & FHWA GEC-7 §3.4)
- Parametric interactive SVG CAD cross-sections (`InteractiveCrossSectionSvg.tsx`) for nail-head assembly and borehole encapsulation.
- Printable bilingual calculation booklet and multi-page A4 PDF export (`ReportModal.tsx` via `window.print()`, `jsPDF`, and `html2canvas`).
- Strict `*.snda` JSON project serialization (`src/utils/sndaFile.ts`), browser `localStorage` persistence, and portable desktop disk storage (`SoilNailData/` via `/api/storage`).
- Multi-platform packaging scripts: Windows portable `.exe` C# loopback launcher (`scripts/SoilNailLauncher.cs`, `build-portable-exe.bat`), standalone offline launcher (`start-offline-app.bat`), PWA manifest/service worker, Android APK builder (`build-apk.bat`), and GitHub Actions workflow (`.github/workflows/build-all.yml`).
