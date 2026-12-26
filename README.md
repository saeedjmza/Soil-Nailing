<div align="center">

# AASHTO & FHWA Soil Nail Design Suite (`SoilNailDesignSuite`)

**Bilingual (English / Persian) LRFD Internal Design, Facing Check, Corrosion Assessment, and Engineering Calculation Booklet Generator for Soil Nail Walls**

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](#download-and-releases)
[![Package ID](https://img.shields.io/badge/package-ir.zavareh.soilnail-0f766e.svg)](#download-and-releases)
[![Standards](https://img.shields.io/badge/standards-AASHTO%20LRFD%202020%20%7C%20FHWA--NHI--14--007-indigo.svg)](#calculation-methods-and-engineering-references)
[![Validation Status](https://img.shields.io/badge/verification-Pending%20Independent%20Benchmarks-amber.svg)](#verification-and-validation-status)
[![License](https://img.shields.io/badge/license-Apache--2.0-green.svg)](./LICENSE)

[فارسی (Persian Documentation)](./README_FA.md) • [Installation Guide](./docs/en/installation.md) • [User Guide](./docs/en/user-guide.md) • [Calculation Methods](./docs/en/calculation-method.md) • [Known Limitations](./docs/en/limitations.md) • [Validation Plan](./validation/README.md)

</div>

---

## Project Purpose and Intended Users

**AASHTO & FHWA Soil Nail Design Suite** (`SoilNailDesignSuite`, `v1.0.0`, Package ID: `ir.zavareh.soilnail`) is a free, open-source engineering application designed for **Iranian and international geotechnical engineers, structural designers, and civil engineering reviewers** working on soil nail walls and anchored excavations.

The application implements the **internal LRFD strength-limit-state component checks**, **preliminary system sizing estimates**, **temporary and permanent shotcrete/concrete facing checks**, **AASHTO electrochemical soil aggressiveness and corrosion protection classification**, **interactive parametric SVG engineering cross-sections**, and **bilingual (Persian RTL / English LTR) calculation booklets** based on:
- **AASHTO LRFD Bridge Design Specifications (9th Edition, 2020)** — Section 11.12, Section 11.5.7, Table 3.4.1-2
- **FHWA-NHI-14-007 (Geotechnical Engineering Circular No. 7 — Soil Nail Walls Reference Manual, 2015)**
- **Clouterre (1991)** nail-head load relation ($T_0$)

> **Important Engineering Notice:** This application evaluates **component-level internal and facing design** for a user-specified maximum nail tensile force ($T_{\max}$) and effective bond length ($L_p$). It does **not** perform 2D limit-equilibrium global slip-surface stability analysis. Independent global slope stability software or verified hand calculations are required for final design. See [Known Limitations](./docs/en/limitations.md).

---

## Main Features (Verified in Source Code)

- **Bilingual Interface (`fa` / `en`):** Instant switching between Persian (RTL) and English (LTR) UI, technical terminology, parameter guidance, and calculation booklets (`src/App.tsx`, `src/utils/translations.ts`).
- **Preliminary System Sizing (`calculatePreliminaryNailingEstimate`):** Estimates Coulomb/Rankine active earth pressure coefficient $K_a$ (for vertical or battered wall faces and horizontal or sloped backfills with $\delta = 0$), active earth pressures, preliminary upper and cohesion-adjusted $T_{\max}$ (FHWA Section 5.2), recommended total nail length range ($0.7H$ to $1.0H$), and estimated unbonded/bonded length split.
- **5 Core LRFD Internal & Structural Design Modules (`src/utils/calculations.ts`):**
  1. **Nail Head Load ($T_0$) & Tendon Tensile Resistance (`calculateTendonCapacity`, AASHTO 11.12.6.1):** Computes $T_0$ via Clouterre spacing factor, required steel area $A_{s,\text{req}}$, nominal/factored capacity $\phi_T R_T$, and Demand/Capacity / Capacity/Demand ratios across Grade 60, 75, 95, and 150 bars.
  2. **Grout-Ground Pullout Resistance (`calculatePulloutCapacity`, AASHTO 11.12.5.2):** Evaluates $\phi_{PO} R_{PO} = \phi_{PO} (\pi D_D L_p q_u)$ with a built-in AASHTO presumptive bond strength reference table (`PRESUMPTIVE_BOND_STRENGTHS`) across coarse-grained soils, fine-grained soils, and rock formations.
  3. **Nail Head Bearing Plate Design (`calculateBearingPlate`):** Checks net bearing stress against shotcrete ($f_p = 0.7 f'_c$) and classical ASD cantilever bending stress ($F_b = 0.75 F_y$) for square plates with a central drillhole.
  4. **Temporary & Permanent Facing Design (`calculateFacingFlexure`, `calculateFacingPunching`, `calculateHeadedStuds`):** Evaluates flexural resistance $R_{FF}$ and punching shear resistance $R_{FP}$ for both initial temporary shotcrete and permanent concrete facings, plus headed-stud tensile resistance $R_{FH}$ for permanent walls (bypassing permanent facing and headed studs when service life is set to `temporary`).
  5. **Soil Corrosiveness & Corrosion Protection Evaluation (`evaluateCorrosionProtection`, AASHTO 11.12.8):** Evaluates 5 soil electrochemical criteria ($\text{pH}$, resistivity/EC, chlorides, sulfates, organics with the $\rho \ge 5000\ \Omega\cdot\text{cm}$ waiver), distinguishes `temporary` (< 2 years, exempt) vs. `permanent` (> 75 years), and checks Class A corrugated PVC/HDPE duct wall thickness, inside diameter, and internal grout clearance versus Class B eligibility.
- **Interactive Parametric SVG Engineering Cross-Sections (`InteractiveCrossSectionSvg.tsx`):** Dynamically updates nail-head connection geometry (showing the $45^\circ$ punching cone toggle and dimension lines) and borehole encapsulation cross-sections based on active design inputs.
- **Calculation Booklet & PDF/Print Export (`ReportModal.tsx`):** Generates a structured engineering calculation report supporting browser print (`window.print()`) and client-side A4 PDF export (`jsPDF` + `html2canvas`).
- **Scenario Save / Load (`*.snda`) & Multi-Target Packaging:**
  - Lossless scenario serialization in `*.snda` JSON format (`src/utils/sndaFile.ts`) with saved presets (`SAMPLE_PROJECT_FROM_PDF`, `DEEP_EXCAVATION_PRESET`).
  - Browser PWA offline support (`vite-plugin-pwa`), standalone Windows Portable `.EXE` wrapper (`scripts/SoilNailLauncher.cs` + `build-portable-exe.bat`) with local disk persistence (`SoilNailData/`), and Android APK packaging paths (`build-apk.bat` via Capacitor / GitHub Actions / PWABuilder).

---

## Screenshots — Windows Desktop (English Interface — v1.0.0)

### 1. Project Information & Booklet Header (`1. Project Info`)
![Project Information and Booklet Metadata](docs/images/00-project-info.png)

### 2. Nailing System Specifications & Preliminary Sizing (`2. Nailing System`)
![Nailing System Specifications and FHWA GEC-7 Preliminary Sizing](docs/images/01-system-specs-and-dashboard.png)

### 3. LRFD Internal & Structural Design Modules (`3. Design`)
![LRFD Internal Design Modules — Tendon, Pullout, Plate, Facings, Corrosion](docs/images/02-calculation-modules.png)

### 4. Interactive Parametric CAD Cross-Sections (`4. Drawing`)
![Interactive CAD Nail Head and Borehole Encapsulation Cross-Sections](docs/images/03-cad-cross-sections.png)

### 5. Engineering Supervision Dashboard & Calculation Booklet PDF (`5. Report`)
![Executive Supervision Dashboard and Bilingual Calculation Booklet PDF](docs/images/04-calculation-booklet-pdf.png)

### 6. Integrated Help — Step-by-Step Guide, Theory, References & Glossary (`Help`)
![Integrated Help Modal with Step-by-Step Guide, Standards References, and Glossary](docs/images/05-help-guide-and-references.png)

### 7. About Dialog — Synced Version (`v1.0.0`) & Package ID (`ir.zavareh.soilnail`)
![About Dialog showing v1.0.0 and ir.zavareh.soilnail](docs/images/06-windows-about-version.png)

---

## Screenshots — Android Mobile App (`ir.zavareh.soilnail` — v1.0.0)

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/android/android-01-project-info.png" alt="Android Project Info" width="240"/><br/><sub><b>1. Project Info</b></sub></td>
    <td align="center" width="33%"><img src="docs/images/android/android-02-system-specs.png" alt="Android Nailing System" width="240"/><br/><sub><b>2. Nailing System</b></sub></td>
    <td align="center" width="33%"><img src="docs/images/android/android-03-design-modules.png" alt="Android LRFD Design" width="240"/><br/><sub><b>3. Design Modules</b></sub></td>
  </tr>
  <tr>
    <td align="center" colspan="3">
      <img src="docs/images/android/android-04-cad-drawing.png" alt="Android Interactive CAD" width="240"/>
      &nbsp;&nbsp;&nbsp;&nbsp;
      <img src="docs/images/android/android-05-report-dashboard.png" alt="Android Report Dashboard" width="240"/>
      <br/><sub><b>4. Interactive CAD Cross-Sections</b> &nbsp;•&nbsp; <b>5. Report &amp; Supervision Dashboard</b></sub>
    </td>
  </tr>
</table>

---

## Installation Instructions

### Option 1: Run from Source (Web / Development Mode)

**Prerequisites:**
- [Node.js](https://nodejs.org/) v20+ (v22 recommended) and `npm`

```bash
git clone https://github.com/saeedjmza/Soil-Nailing.git
cd Soil-Nailing
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

To build the static production web bundle (`dist/`):

```bash
npm run build
npm run preview
```

### Option 2: Windows Portable Desktop `.EXE` (No External Browser Bar)

1. Build on Windows (requires Node.js and the built-in .NET Framework 4.x `csc.exe` compiler included with Windows 10/11, plus Microsoft Edge or Google Chrome runtime on the host PC):
   ```bat
   build-portable-exe.bat
   ```
2. Output is generated at `release\SoilNailDesignSuite1.0.exe` (packs `dist\` into `resources\app_assets.bundle` and embeds it into a standalone loopback launcher running on `127.0.0.1:47291`, saving user data to `SoilNailData\` alongside the executable).
3. Alternatively, double-click `start-offline-app.bat` to build and launch directly in Edge/Chrome app mode without compiling an `.exe`.

### Option 3: Android Application (`.APK` / PWA)

- **Native ARMv8 APK (`arm64-v8a`):** Run `build-apk.bat` on Windows (requires Node.js, Java JDK 17+, and Android SDK Command-Line Tools; uses Capacitor v6 + Gradle to produce `release\SoilNailDesignSuite1.0-arm64-v8a.apk`) or trigger the GitHub Actions workflow `.github/workflows/build-all.yml`.
- **PWA Install:** When served over HTTPS on a public URL, install directly from Chrome/Samsung Internet via **Install App**, or package via PWABuilder using a publicly reachable HTTPS deployment. *(Note: `AndroidInstallModal.tsx` references a preview deployment URL whose public availability is currently **Not verified**).*

Detailed instructions and troubleshooting are available in [docs/en/installation.md](./docs/en/installation.md).

---

## Basic Usage Instructions

1. **Project Identification (`1. Project Info` tab):** Enter project name, document number, client, consultant, designer, checker, date, and design notes, or load one of the built-in presets (`SAMPLE_PROJECT_FROM_PDF` or `DEEP_EXCAVATION_PRESET`).
2. **System Specifications (`2. Nailing System` tab):** Define excavation height ($H$), wall batter ($\alpha$), backslope ($\beta$), nail inclination ($\theta$), total nail length ($L$), surcharge ($q_s$), soil unit weight ($\gamma$), cohesion ($c'$), friction angle ($\phi'$), grid spacing ($S_h, S_v$), and service life (`temporary` vs. `permanent`). Review the preliminary $K_a$ and FHWA $T_{\max}$ sizing estimate and optionally apply estimated $T_{\max}$ / $L_p$ to the calculation tabs.
3. **Run Design Checks (`3. Design` tab):** Step through Modules **1–5** (Tendon, Pullout, Bearing Plate, Facing Flexure/Punching/Headed Studs, and Corrosion Protection) or switch to **All Sections** view. Watch the live top **Design Summary Card** (`OK` / `NG` and CDR/DCR indicators).
4. **Inspect CAD Diagrams (`4. Drawing` tab):** Toggle between Nail Head Assembly and Borehole Encapsulation cross-sections, $45^\circ$ punching shear cone, and dimension overlays.
5. **Save, Help & Export (`5. Report` tab, `File` & `Help` menus):** Save scenarios locally or export `.snda` project files via **Project Manager** (`Ctrl+S` / `Ctrl+O`), access the **Step-by-Step Guide** and **Theory, References & Glossary** from the **Help** menu, and open **5. Report** to print or download a multi-page A4 PDF.

See [docs/en/user-guide.md](./docs/en/user-guide.md) for full workflow documentation.

---

## Calculation Methods and Engineering References

All active equations reside in [`src/utils/calculations.ts`](./src/utils/calculations.ts) and reference tables in [`src/constants/standardsData.ts`](./src/constants/standardsData.ts):

| Module | Function (`src/utils/calculations.ts`) | Primary Standard Reference | Key Relationship |
| --- | --- | --- | --- |
| Preliminary Sizing | `calculatePreliminaryNailingEstimate` | FHWA-NHI-14-007 §5.2 | Coulomb $K_a$ ($\delta=0$), $T_{\max,\text{est}}$, $L \in [0.7H, 1.0H]$ |
| Nail Head Force | `calculateNailHeadTension` | Clouterre (1991) | $T_0 = T_{\max}[0.6 + 0.2(\max(S_h,S_v)-1)]$ |
| Tendon Tension | `calculateTendonCapacity` | AASHTO LRFD 11.12.6.1 | $\phi_T R_T = \phi_T A_s f_y \ge \gamma_{p\text{-EV}} T_{\max}$ |
| Ground Pullout | `calculatePulloutCapacity` | AASHTO LRFD 11.12.5.2 | $\phi_{PO} R_{PO} = \phi_{PO} \pi D_D L_p q_u \ge \gamma_{p\text{-EV}} T_{\max}$ |
| Bearing Plate | `calculateBearingPlate` | FHWA-NHI-14-007 & AISC ASD (plate bending) | $f_p = 0.7 f'_c$ bearing; $F_b = 0.75 F_y$ cantilever plate flexure |
| Facing Flexure | `calculateFacingFlexure` | AASHTO LRFD 11.12.6.2.2 / FHWA GEC-7 | $R_{FF} = 0.0038\,C_F\,f_y\,F$ |
| Facing Punching | `calculateFacingPunching` | AASHTO LRFD 11.12.6.2.2 / FHWA GEC-7 | $V_F = 330\sqrt{f'_c}\,\pi D_c'\,h_c$, $R_{FP} = C_p V_F$ |
| Headed Studs | `calculateHeadedStuds` | AASHTO LRFD 11.12.6.2.3 (tension only) | $R_{FH} = N_H A_s f_{y,hs}$ |
| Corrosion | `evaluateCorrosionProtection` | AASHTO LRFD 11.12.8 / FHWA GEC-7 §3.4 | Temporary exempt; Permanent Class A/B thresholds & duct clearance |

Full mathematical derivations, units, and resistance/load factor notes are documented in [docs/en/calculation-method.md](./docs/en/calculation-method.md).

---

## Supported Input and Output Parameters

- **Inputs:** Project metadata; wall & ground geometry ($H$, $\alpha$, $\beta$, $\theta$, $L$, $S_h$, $S_v$); surcharge $q_s$ and single-layer Mohr-Coulomb parameters ($\gamma$, $c'$, $\phi'$); tendon $T_{\max}$, $\gamma_{p\text{-EV}}$, steel grade, $f_y$, $\phi_T$, bar diameter; drillhole diameter $D_D$, effective bond length $L_p$, bond strength $q_u$, $\phi_{PO}$; bearing plate width $B$, center hole diameter $D_{\text{hole}}$, thickness $t$, $f_{y,\text{plate}}$, $f'_{c,\text{shotcrete}}$; temporary & permanent facing thickness, $f'_c$, $f_y$, mesh reinforcement ($a_{vn}, a_{vm}, a_{hn}, a_{hm}$), $C_F$, $C_p$, $\phi_{FF}$, $\phi_{FP}$; headed stud count $N_H$, diameter, type (`A307`/`A325`), $f_{y,hs}$, $\phi_{FH}$; soil electrochemical tests ($\text{pH}$, $\rho$/$\text{EC}$, $\text{Cl}^-$, $\text{SO}_4^{2-}$, organics), service life (`temporary`/`permanent`), corrosion protection class, and duct dimensions.
- **Outputs:** Preliminary $K_a$, active pressure, and estimated $T_{\max}$/$L_p$; nail head load $T_0$; factored demands vs. nominal/factored resistances, DCR and CDR values, required steel area $A_{s,\text{req}}$ and required plate thickness $t_{\text{req}}$; facing and stud pass/fail status; corrosion aggressiveness flags, recommended protection class, duct compliance status; global pass flag (`isOverallPassed`); interactive CAD SVG diagrams; `.snda` project files; printable/PDF engineering booklet.

---

## Known Limitations

Engineers using v1.0 must account for the following verified scope boundaries (detailed in [docs/en/limitations.md](./docs/en/limitations.md)):
1. **No Global Limit-Equilibrium Stability Analysis:** Slip-surface searches (Bishop, Janbu, Spencer, or Morgenstern-Price) are **not implemented**. Users must determine $T_{\max}$ and $L_p$ externally.
2. **No Seismic / Pseudo-Static Loading ($k_h, k_v$)** and **No Groundwater / Pore-Water Pressure / Seepage** modeling.
3. **Homogeneous Single-Layer Preliminary Soil Model:** `SystemSpecsInputs` uses one uniform ($\gamma, c', \phi'$) soil layer for preliminary $K_a$ and $T_{\max}$ estimates.
4. **Headed-Stud Tension Only:** `calculateHeadedStuds` verifies stud steel tensile capacity only; concrete cone breakout / pryout checks per ACI 318 / AASHTO are **not implemented**.
5. **Bearing Plate Method Mix:** `calculateBearingPlate` uses allowable bearing $0.7 f'_c$ alongside classical ASD cantilever bending ($F_b = 0.75 F_y$ in $\text{kgf/cm}^2$) under service load $T_0$ rather than LRFD plastic yield-line design.
6. **External & Displacement Checks Omitted:** Basal heave, sliding, overturning, bearing capacity, global facing-failure checks, and lateral wall deformation are not computed.

---

## Verification and Validation Status

- **Current Status:** **Pending Independent Verification (`Not verified`)**
- No automated unit test suite or benchmark regression script is currently shipped in `package.json`.
- A structured, reproducible verification plan and empty benchmark/results templates have been prepared under [`validation/`](./validation/README.md) so contributors and geotechnical reviewers can execute traceable checks against FHWA-NHI-14-007 worked examples and independent hand calculations.

---

## Roadmap

Planned non-binding development items (subject to community and engineering review):
1. Execute and publish independent engineering benchmark verification reports (`validation/`).
2. Add an automated unit test suite (e.g., Vitest) covering all functions in `src/utils/calculations.ts` and `src/utils/sndaFile.ts`.
3. Add concrete breakout resistance check for headed studs (`AASHTO 11.12.6.2.3`).
4. Explore groundwater table, seismic pseudo-static ($k_h$) load increments, and multi-row nail profile modeling.
5. Clean up unused template packages in `package.json`.

---

## Contribution Guidelines

Contributions from geotechnical engineers, structural designers, and frontend/desktop developers are welcome!
- Read [CONTRIBUTING.md](./CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) before opening a Pull Request.
- Any modification to `src/utils/calculations.ts` or `src/constants/standardsData.ts` **must** include traceable engineering formulas, AASHTO/FHWA clause citations, and independent hand-calculation verification.

---

## License

This software is licensed under the **Apache License, Version 2.0** (`Apache-2.0`). See the [LICENSE](./LICENSE) file for the full terms, warranty disclaimer, and limitation of liability.

---

## Download and Releases

- **Source Repository:** https://github.com/saeedjmza/Soil-Nailing
- **GitHub Releases (Signed APK / Windows EXE / Complete ZIP):** https://github.com/saeedjmza/Soil-Nailing/releases
- **Package ID:** `ir.zavareh.soilnail`
- **Automated Versioning & Signing:** Every GitHub Actions build automatically increments the release version with `0–9` digit rollover starting at `1.0.0` (`1.0.9` → `1.1.0`, `1.9.9` → `2.0.0`), syncs the version into the UI, Windows EXE, and Android APK (`versionCode = major*100 + minor*10 + patch`), signs release artifacts when GitHub Secrets are configured, and publishes a new GitHub Release.
- **Build Locally:** Run `build-portable-exe.bat` (Windows `.exe`), `build-apk.bat` (Android `.apk`), or `npm run build` (Web PWA).

---

## Bug Reporting, Calculation Discrepancies, and Contact

- **Software Bugs, Feature Requests & Engineering Discrepancies:** Please open an issue via [GitHub Issues](https://github.com/saeedjmza/Soil-Nailing/issues/new/choose) using the dedicated templates (**Bug Report**, **Feature Request**, or **Engineering Calculation Discrepancy**).
- **Lead Engineer & Scientific Director:** Dr. Saeed Jamali Zavareh — Ph.D. in Rock Mechanics Engineering, Faculty Member, Tarbiat Modares University
  - Academic Email: `s.jamali@modares.ac.ir`
  - Personal Email: `Saeed.jm.za@gmail.com`
