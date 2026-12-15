# User Guide (English)

This guide walks through the workflow of **AASHTO & FHWA Soil Nail Design Suite (`SoilNailDesignSuite` v1.0)** from project setup to final calculation booklet export.

---

## 1. Main Workspace Navigation

The desktop command bar (`DesktopHeader.tsx`) provides:
- **Top Menu Bar:** `File` (New, Load Preset, Open `.snda`, Save `.snda`, Project Manager, Print/PDF), `Edit` (Undo `Ctrl+Z`, Redo `Ctrl+Y`), `View` (Zoom In/Out/Reset, Fullscreen, Compact Header), `Language` (`FA` ↔ `EN`), `Windows Desktop` / `Android APK` modals, `Help` (Step-by-Step Guide, Theory, References & Glossary, About).
- **5 Primary Workspace Tabs:**
  1. `1. Project Info` (`project`) — Project metadata, party identification, design notes, and sample presets.
  2. `2. Nailing System` (`system`) — Excavation geometry, soil parameters, nail spacing, service life, and preliminary $K_a$ / $T_{\max}$ sizing.
  3. `3. Design` (`calc`) — 5 sequential LRFD/structural check modules (or **All Sections** continuous view).
  4. `4. Drawing` (`cad`) — Standalone full-width interactive parametric CAD cross-sections (`InteractiveCrossSectionSvg`).
  5. `5. Report` (`report`) — Inline calculation booklet preview with Print & A4 PDF export (`ReportModal.tsx`).
- **Integrated Help & References (`Help` Menu / `GuidanceModal.tsx`):** Houses the interactive **Step-by-Step Guide** (`StepByStepGuide.tsx`) and **Theory, References & Bilingual Glossary** (`TechnicalReferencesAndGlossary.tsx`) in one modal accessible from anywhere in the workspace.

---

## 2. Live Design Summary Dashboard

A collapsible **Design Summary Card** (`DesignSummaryCard.tsx`) stays accessible at the top of the engineering workspace:
- Displays overall compliance status (`OK` / `NG`).
- Summarizes key outputs (`T0`, Tendon CDR, Pullout CDR, Plate check, Temp Facing Flexure/Punching CDRs, Perm Facing & Headed Studs CDRs when `permanent` is selected, and Corrosion status).
- Clicking any summary tile jumps directly to that calculation module (or facing sub-tab).

---

## 3. Step-by-Step Design Workflow

### Step 1: Project Metadata & Presets (`1. Project Info` Tab)
- Fill in Project Name, Document/Project Number, Client, Consultant, Designer, Checker, Date, and Design Notes (`ProjectInfoCard.tsx`).
- Optionally load one of the two verified built-in presets:
  - **Default Standard Sample (`SAMPLE_PROJECT_FROM_PDF`):** 12.0 m permanent soil nail wall ($T_{\max} = 178\ \text{kN}$, $\phi 32$ bar, aggressive soil with $\rho = 774\ \Omega\cdot\text{cm}$ requiring Class A encapsulation).
  - **Deep Urban Excavation (`DEEP_EXCAVATION_PRESET`):** 18.0 m temporary excavation ($T_{\max} = 145\ \text{kN}$, $\phi 28$ bar, non-aggressive soil, temporary corrosion exemption).

![Project Information Tab](../images/00-project-info.png)

### Step 2: System Specifications & Preliminary Sizing (`2. Nailing System` Tab)
- Enter excavation height $H\ (\text{m})$, wall face batter $\alpha\ (^\circ)$, backslope angle $\beta\ (^\circ)$, nail inclination $\theta\ (^\circ)$, total nail length $L\ (\text{m})$, surcharge $q_s\ (\text{kPa})$, and single-layer soil parameters ($\gamma\ [\text{kN/m}^3]$, $c'\ [\text{kPa}]$, $\phi'\ [^\circ]$).
- Select grid spacing $S_h, S_v\ (\text{m})$ and choose wall **Service Life**:
  - **Temporary (< 2 years):** Exempts permanent facing checks, headed studs, and permanent corrosion protection checks from overall pass/fail evaluation.
  - **Permanent (> 75 years):** Enables permanent concrete facing, headed studs, and full Class A / Class B corrosion protection checks.
- Review the **Preliminary Sizing Card** ($K_a$, $\sigma_a$, $\sigma_{a,\text{adj}}$, recommended length $0.7H$–$1.0H$, preliminary $T_{\max}$ estimates, and estimated bond length $L_p$). You can apply estimated $T_{\max}$ or $L_p$ into Modules 1 and 2 as a starting point, then replace them with values from an external 2D limit-equilibrium analysis before final design.

![Nailing System Specifications and Preliminary Sizing](../images/01-system-specs-and-dashboard.png)

### Step 3: Tendon Tensile Resistance (`Calculations → Module 1`)
- Verify or enter design $T_{\max}\ (\text{kN})$ and load factor $\gamma_{p\text{-EV}}$ (default `1.35`).
- Choose steel grade (`Grade60` $400\ \text{MPa}$, `Grade75` $520\ \text{MPa}$, `Grade95` $655\ \text{MPa}$, `Grade150` $1035\ \text{MPa}$) or custom yield stress $f_y\ (\text{MPa})$ and resistance factor $\phi_T$.
- Pick standard bar diameter (`20` to `50 mm`) and verify $A_{s,\text{provided}} \ge A_{s,\text{req}}$ and $\text{CDR} \ge 1.0$.

### Step 4: Pullout Resistance (`Calculations → Module 2`)
- Enter drillhole diameter $D_D\ (\text{mm})$, effective bond length behind the critical slip surface $L_p\ (\text{m})$, grout-ground bond strength $q_u\ (\text{kPa})$, and resistance factor $\phi_{PO}$ (default `0.65`).
- Use the **AASHTO Table** button to browse `PRESUMPTIVE_BOND_STRENGTHS` across coarse soils, fine soils, and rock formations and populate a preliminary $q_u$ value (field pullout verification tests remain essential).

### Step 5: Nail Head Bearing Plate (`Calculations → Module 3`)
- Enter square plate width $B\ (\text{cm})$, center hole diameter $D_{\text{hole}}\ (\text{cm})$, plate thickness $t\ (\text{cm})$, plate yield stress $f_{y,\text{plate}}\ (\text{MPa})$, and shotcrete $f'_c\ (\text{MPa})$, or click a preset plate size.
- Verify both **Net Bearing Area** ($A_{\text{net}} \ge A_{\text{req}}$) and **Cantilever Flexural Stress** ($\sigma_b \le 0.75 F_y$).

### Step 6: Facings & Headed Studs (`Calculations → Module 4`)
- Switch between sub-tabs:
  1. **Temporary Shotcrete Facing:** Set thickness $h_{\text{temp}}\ (\text{mm})$, $f'_c$, $f_y$, $C_F$ (auto-interpolated between `2.0` at 100 mm and `1.0` at $\ge 200$ mm when thickness changes), $C_p$, and welded wire mesh/rebar areas ($a_{vn}, a_{vm}, a_{hn}, a_{hm}$ via preset mesh or manual diameter/spacing).
  2. **Permanent Concrete Facing** *(active when Service Life = Permanent)*: Configure thickness $h_{\text{perm}}$, $f'_c$, $f_y$, $C_F$, $C_p$, and flexural reinforcement.
  3. **Headed Studs** *(active when Service Life = Permanent)*: Set stud count $N_H$, stud diameter, stud grade (`A307` $\phi_{FH}=0.70$ or `A325` $\phi_{FH}=0.80$), and $f_{y,hs}$.

![LRFD Design Calculation Modules](../images/02-calculation-modules.png)

### Step 7: Corrosion Protection (`Calculations → Module 5`)
- For **Permanent** walls, input lab test results: $\text{pH}$, soil resistivity $\rho\ (\Omega\cdot\text{cm})$ or electrical conductivity $\text{EC}\ (\text{dS/m})$ (synchronized via $\rho = 1000/\text{EC}$), chlorides ($\text{ppm}$), sulfates ($\text{ppm}$), and organic content (`%`).
- Review soil aggressiveness evaluation (including the $\rho \ge 5000\ \Omega\cdot\text{cm}$ waiver for chlorides/sulfates).
- Select **Class A** (PVC min `1.0 mm` / HDPE min `1.5 mm` corrugated duct, inside diameter $\ge d_{\text{bar}} + 10\ \text{mm}$, internal grout clearance $\ge 5.0\ \text{mm}$) or **Class B** (allowed only when soil is **Non-Aggressive**).

### Step 8: CAD Cross-Sections & Calculation Booklet (`4. Drawing` & `5. Report` Tabs)
- Inspect parametric **Nail Head Connection** and **Borehole Encapsulation** SVG drawings, toggling the $45^\circ$ punching cone and dimension overlays.
- Open the **5. Report** tab to preview the full bilingual calculation booklet, print (`window.print()`), or export a multi-page A4 PDF (`Download PDF`).

![Interactive CAD Cross-Sections](../images/03-cad-cross-sections.png)

![Engineering Supervision Dashboard and Calculation Booklet PDF](../images/04-calculation-booklet-pdf.png)

### Step 9: Parameter Guide, References & Glossary (`Help` Menu)
- Open **Help** in the top menu bar (or bottom mobile bar) at any time to browse the **Step-by-Step Guide** and **Theory, References & Bilingual Glossary**.

![Integrated Help Modal — Guide, References and Glossary](../images/05-help-guide-and-references.png)

---

## 4. Saving, Loading, and Project Management (`.snda` Files)

- **Workspace Auto-Save:** Active inputs, language, zoom level, and header layout automatically persist locally (`localStorage` in browsers; `SoilNailData/` JSON files in the Windows Portable `.EXE`).
- **Project Manager (`Ctrl+O` / File Menu):** Save multiple named scenarios locally or export/import portable **`.snda`** JSON files (`src/utils/sndaFile.ts`). Importing strictly validates `.snda` extension and normalizes fields cleanly via `normalizeDesignState()`.
