# Known Engineering & Software Limitations (English)

This document explicitly identifies all engineering scope boundaries, simplifying assumptions, unimplemented checks, and software risks verified in **AASHTO & FHWA Soil Nail Design Suite v1.0**. Engineers must review these limitations before applying software outputs to any project.

---

## 1. Engineering Scope Limitations

### 1.1 No Global Limit-Equilibrium Stability Analysis
- The software does **not** perform 2D or 3D slip-surface searches (e.g., Bishop, Janbu, Spencer, Morgenstern-Price, or logarithmic-spiral analyses).
- **Impact:** Maximum nail tensile force ($T_{\max}$) and effective bond length behind the critical slip surface ($L_p$) are **user-supplied inputs**. While the **System Specs** tab provides a simplified preliminary $T_{\max}$ and $L_p$ estimator (`calculatePreliminaryNailingEstimate`), FHWA-NHI-14-007 requires global limit-equilibrium modeling to determine final nail forces, nail length distribution by row, and global resistance/safety factors.

### 1.2 No Seismic / Pseudo-Static Loading
- Horizontal and vertical seismic acceleration coefficients ($k_h, k_v$) and dynamic earth pressure increments (Mononobe-Okabe or seismic slip-surface methods) are **not implemented** anywhere in `src/utils/calculations.ts`.
- **Impact:** Seismic zones (including most regions of Iran) require external dynamic stability analysis to determine seismic $T_{\max,\text{seismic}}$ and appropriate LRFD Extreme Event load/resistance factors before entering values manually.

### 1.3 No Groundwater, Pore-Water Pressure, or Seepage Effects
- Water table depth ($d_w$), hydrostatic pore pressure, buoyant unit weight ($\gamma'$), and seepage forces are **not modeled** in `SystemSpecsInputs` or `calculations.ts`.
- **Impact:** Preliminary earth pressure estimates assume dry/moist single-layer soil without hydrostatic head behind the wall facing.

### 1.4 Single-Layer Homogeneous Preliminary Soil Profile
- Preliminary sizing accepts only one uniform set of Mohr-Coulomb parameters ($\gamma, c', \phi'$). Multi-layered strata, dipping soil boundaries, rock sockets, or weak clay seams cannot be modeled in preliminary sizing.
- Preliminary $K_a$ assumes zero wall-soil interface friction ($\delta = 0$) and clamps inputs silently to $\phi' \in [10^\circ, 55^\circ]$, $\alpha \in [0^\circ, 30^\circ]$, $\beta \in [0^\circ, \phi' - 1^\circ]$, and $H \ge 1\ \text{m}$.

### 1.5 Unchecked Headed-Stud Concrete Breakout Limit State
- `calculateHeadedStuds` checks **steel stud tensile yielding/rupture capacity only** ($R_{FH} = N_H A_s f_{y,hs}$).
- **Omitted Check:** Concrete cone breakout strength and side-face blowout per **AASHTO LRFD 11.12.6.2.3 / ACI 318 Chapter 17** (which frequently governs thin permanent concrete facings with short studs) are **not implemented**. Engineers must check concrete breakout capacity independently based on actual stud embedment length and spacing.

### 1.6 Bearing Plate Method Mixing (ASD Plate Bending vs. LRFD Facing Checks)
- `calculateBearingPlate` compares net shotcrete bearing against allowable stress $f_p = 0.7 f'_c$ and evaluates cantilever plate bending using classical **Allowable Stress Design** ($F_b = 0.75 F_y$) converted to $\text{kgf/cm}^2$ under **unfactored service head tension $T_0$**.
- All other structural/geotechnical modules use LRFD factored loads ($\gamma_{p\text{-EV}} T_{\max}$ or $\gamma_{p\text{-EV}} T_0$) and resistance factors ($\phi$). Users must verify compatibility with their governing design code edition.

### 1.7 Additional Structural & Geotechnical Checks Not Implemented
- **External Stability:** Basal heave, global sliding, overturning/eccentricity, and foundation bearing capacity below the wall toe.
- **Serviceability:** Lateral wall deflections, ground surface settlements behind the excavation, and facing crack-width control.
- **Row-by-Row Optimization:** Calculations check a single representative nail/facing bay rather than individual rows with varying $T_{\max,i}$, $L_{p,i}$, overburden stress, or corner effects.
- **Unverified Corrosion Parameters:** Centralizer spacing (`internalCentralizerSpacing`, `externalCentralizerSpacing`), epoxy thickness, galvanizing weight, and Class B grout cover inputs are recorded in project state and CAD diagrams, but `evaluateCorrosionProtection` only enforces pass/fail logic on soil chemistry and Class A duct wall thickness / inside diameter / clearance.

---

## 2. Software & Verification Limitations

1. **Verification Status (`Not verified`):** No automated test suite (`vitest`/`jest`) exists in `package.json`, and formal benchmark comparisons against FHWA-NHI-14-007 worked examples are currently pending (`validation/`).
2. **Custom Bar Area Not Wired:** `TendonInputs.selectedCustomArea` exists in `src/types/nailing.ts`, but `calculateTendonCapacity` computes bar area strictly from `barDiameter`.
3. **Zero / Small-Value Edge Cases:**
   - Entering `Tmax = 0` passes all division guards via `Math.max(..., 0.001)`, which can produce artificially large CDR values.
   - `calculateNailHeadTension` uses $0.6 + 0.2(\max(S_h, S_v) - 1)$, which drops below $0.6$ if spacing is entered below $1.0\ \text{m}$.
4. **Browser PDF Export Rendering:** Client-side PDF export (`ReportModal.tsx`) rasterizes the HTML report via `html2canvas` before embedding images into `jsPDF`. Multi-page A4 splits can slice across table rows depending on viewport zoom/DPI; for archival consulting submissions, browser **Print → Save as PDF** often produces sharper vector text.
5. **No Automatic File Locking or Cloud Sync:** Data lives locally in browser `localStorage` or `SoilNailData/` beside the portable `.exe`. Users should export `.snda` backups before clearing browser storage or moving folders.

---

## 3. Mandatory Engineering Disclaimer

This software is provided as an educational and engineering calculation aid. Final geotechnical and structural design decisions, parameter selection, global stability analyses, construction specifications, and field nail proof/verification testing remain the sole responsibility of a qualified licensed engineer.
