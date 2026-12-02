# Calculation Methods & Source Traceability (English)

This document traces every engineering equation implemented in **`src/utils/calculations.ts`** and **`src/constants/standardsData.ts`** directly to its source function, units, assumptions, and governing reference.

---

## Overview of Units & Sign Conventions

| Quantity | Input Unit | Internal Calculation Unit | Output Unit |
| --- | --- | --- | --- |
| Wall height $H$, nail length $L$, spacing $S_h, S_v$, bond length $L_p$ | $\text{m}$ | $\text{m}$ | $\text{m}$ |
| Angles $\alpha, \beta, \theta, \phi'$ | degrees ($^\circ$) | radians | degrees ($^\circ$) |
| Soil unit weight $\gamma$ | $\text{kN/m}^3$ | $\text{kN/m}^3$ | $\text{kN/m}^3$ |
| Cohesion $c'$, surcharge $q_s$, bond strength $q_u$ | $\text{kPa}$ ($\text{kN/m}^2$) | $\text{kPa}$ | $\text{kPa}$ |
| Nail force $T_{\max}, T_0$, resistances $R_T, R_{PO}, R_{FF}, R_{FP}, R_{FH}$ | $\text{kN}$ | $\text{kN}$ | $\text{kN}$ |
| Material strengths $f_y, f'_c$ | $\text{MPa}$ ($\text{N/mm}^2$) | $\text{MPa}$ (except plate ASD check in $\text{kgf/cm}^2$) | $\text{MPa}$ / $\text{kN}$ |
| Rebar & drillhole diameters $d_{\text{bar}}, D_D$, facing thickness $h$ | $\text{mm}$ | $\text{cm}$ or $\text{m}$ | $\text{cm}^2$, $\text{mm}$ |
| Bearing plate width $B$, hole $D_{\text{hole}}$, thickness $t$ | $\text{cm}$ | $\text{cm}$ | $\text{cm}^2$, $\text{cm}$, $\text{kgf/cm}^2$ |
| Facing mesh areas $a_{vn}, a_{vm}, a_{hn}, a_{hm}$ | $\text{mm}^2/\text{m}$ | $\text{mm}^2/\text{m}$ | $\text{mm}^2$ |

---

## 0. Preliminary Sizing & Earth Pressure Estimate
**Source:** `calculatePreliminaryNailingEstimate(system, Sh, Sv)` in `src/utils/calculations.ts` (lines 23–86)  
**Reference:** FHWA-NHI-14-007 Section 5.2 (preliminary estimation rules)

1. **Input Clamping:**
   - $H = \max(1,\ H_{\text{input}})$
   - $\phi' = \min(55^\circ,\ \max(10^\circ,\ \phi'_{\text{input}}))$
   - Wall batter $\alpha = \min(30^\circ,\ \max(0^\circ,\ \alpha_{\text{input}}))$
   - Backslope $\beta = \min(\max(0^\circ,\ \beta_{\text{input}}),\ \phi' - 1^\circ)$
2. **Active Earth Pressure Coefficient $K_a$ (Coulomb with wall friction $\delta = 0$):**
   - When $\alpha = 0$ and $\beta = 0$:
     $$K_a = \tan^2\left(45^\circ - \frac{\phi'}{2}\right)$$
   - Otherwise:
     $$K_a = \frac{\cos^2(\phi' - \alpha)}{\cos^2(\alpha) \left(1 + \sqrt{\frac{\sin\phi' \sin(\phi' - \beta)}{\cos\alpha \cos(\beta + \alpha)}}\right)^2}$$
     *(Clamped with numerator/denominator numerical guards: $\text{radicand} \ge 0$, $\text{denom} \ge 0.05$, $K_a \ge 0.1$.)*
3. **Active Pressure & Cohesion Adjustment:**
   - Total overburden stress at wall base: $\sigma_v = \gamma H + q_s\ (\text{kPa})$
   - Granular active pressure: $\sigma_a = K_a (\gamma H + q_s)\ (\text{kPa})$
   - Cohesion-adjusted pressure with Rankine lower floor:
     $$\sigma_{a,\text{adj}} = \max\left(0.2\,K_a \gamma H,\ \ K_a(\gamma H + q_s) - 2c'\sqrt{K_a}\right)$$
4. **Preliminary Service Nail Load $T_{\max}$:**
   - Tributary area: $A_t = \max(0.25,\ S_h S_v)\ (\text{m}^2)$
   - Granular upper-bound estimate: $T_{\max,\text{upper}} = 0.75\,\sigma_a\,A_t\ (\text{kN})$
   - Cohesion-adjusted estimate: $T_{\max,\text{adj}} = 0.70\,\sigma_{a,\text{adj}}\,A_t\ (\text{kN})$
5. **Preliminary Geometry Rules:**
   - Recommended nail length range: $L_{\min} = 0.7H$, $L_{\max} = 1.0H$
   - Estimated active wedge unbonded length: $L_u \approx 0.35H$
   - Estimated effective bond length: $L_{p,\text{est}} \approx \max(1.5,\ L - 0.35H)\ (\text{m})$
   - Compliance checks: `isLengthCompliant` ($L \ge 0.7H$) and `isSpacingCompliant` ($S_h S_v \le 4.0\ \text{m}^2$, $S_h \le 2.2\ \text{m}$, $S_v \le 2.2\ \text{m}$).

---

## 1. Nail Head Service Tension $T_0$
**Source:** `calculateNailHeadTension(Tmax, Sh, Sv)` in `src/utils/calculations.ts` (lines 92–96)  
**Reference:** Clouterre (1991) / FHWA-NHI-14-007

$$T_0 = T_{\max} \left[0.6 + 0.2 \left(\max(S_h, S_v) - 1\right)\right]$$

Where $S_h$ and $S_v$ are in meters ($\text{m}$), and $T_{\max}, T_0$ are in $\text{kN}$. *(Note: For spacing smaller than $1.0\ \text{m}$, the linear formula yields a factor below `0.6`—verify minimum $0.5$–$0.6$ bounds externally if sub-meter spacing is used.)*

---

## 2. Tendon Tensile Resistance (LRFD)
**Source:** `calculateTendonCapacity(Tmax, loadFactorEV, fy, phiT, barDiameter)` in `src/utils/calculations.ts` (lines 102–136)  
**Reference:** AASHTO LRFD (2020) §11.12.6.1, Table 3.4.1-2 ($\gamma_{p\text{-EV}} = 1.35$), Table 11.5.7-1 ($\phi_T = 0.75$ for Grade 60/75; $0.65$ for Grade 95/150 in `TendonSection.tsx`)

- Factored tensile demand:
  $$T_u = \gamma_{p\text{-EV}}\,T_{\max}\ (\text{kN})$$
- Provided bar cross-sectional area (calculated geometrically from `barDiameter` $d_b$ in $\text{mm}$):
  $$A_{s,\text{prov}} = \pi \left(\frac{d_b}{20}\right)^2\ (\text{cm}^2)$$
  *(Note: `calculateTendonCapacity` ignores `selectedCustomArea` even though defined in `TendonInputs`.)*
- Nominal & factored tensile resistance:
  $$R_T = \frac{A_{s,\text{prov}} \cdot 100 \cdot f_y}{1000}\ (\text{kN}), \qquad R_{T,r} = \phi_T R_T\ (\text{kN})$$
- Required steel area:
  $$A_{s,\text{req}} = \frac{T_u \cdot 1000}{\phi_T \cdot f_y \cdot 100}\ (\text{cm}^2)$$
- Ratios & Pass Condition:
  $$\text{DCR} = \frac{T_u}{\phi_T R_T}, \qquad \text{CDR} = \frac{\phi_T R_T}{T_u}, \qquad \text{Pass if } \phi_T R_T \ge T_u$$

---

## 3. Grout–Ground Pullout Resistance (LRFD)
**Source:** `calculatePulloutCapacity(Tmax, loadFactorEV, drillholeDiameterMm, effectiveBondLengthM, bondStrengthKPa, phiPO)` in `src/utils/calculations.ts` (lines 143–171)  
**Reference:** AASHTO LRFD (2020) §11.12.5.2, Tables C11.12.5.2-1/2/3 (`PRESUMPTIVE_BOND_STRENGTHS` in `src/constants/standardsData.ts`), Table 11.5.7-1 ($\phi_{PO} = 0.65$)

- Factored demand: $T_u = \gamma_{p\text{-EV}}\,T_{\max}\ (\text{kN})$
- Drillhole diameter in meters: $D_D = \text{drillholeDiameterMm} / 1000\ (\text{m})$
- Nominal pullout resistance:
  $$R_{PO} = \pi D_D L_p q_u\ (\text{kN})$$
- Factored pullout resistance:
  $$R_{PO,r} = \phi_{PO} R_{PO}\ (\text{kN})$$
- Pass condition: $\phi_{PO} R_{PO} \ge T_u$.

---

## 4. Nail Head Bearing Plate Design
**Source:** `calculateBearingPlate(T0, plateWidthCm, holeDiameterCm, plateThicknessCm, fyPlateMPa, fcShotcreteMPa)` in `src/utils/calculations.ts` (lines 177–237)  
**Reference:** FHWA-NHI-14-007 & classical AISC ASD cantilever plate bending

- Allowable shotcrete bearing stress:
  $$f_p = 0.7\,f'_c\ (\text{MPa}) = 0.07\,f'_c\ (\text{kN/cm}^2)$$
- Required & net bearing area:
  $$A_{\text{req}} = \frac{T_0}{0.1\,f_p}\ (\text{cm}^2), \qquad A_{\text{net}} = B^2 - \frac{\pi}{4} D_{\text{hole}}^2\ (\text{cm}^2)$$
- Contact pressure under service load $T_0$ ($1\ \text{kN} = 101.9716\ \text{kgf}$):
  $$q = \frac{101.9716\,T_0}{\max(A_{\text{net}}, 1)}\ (\text{kgf/cm}^2)$$
- Cantilever arm, bending moment per unit width, and ASD allowable stress ($1\ \text{MPa} = 10.19716\ \text{kgf/cm}^2$):
  $$l = \frac{B - D_{\text{hole}}}{2}\ (\text{cm}), \qquad M = \frac{q\,l^2}{2}\ (\text{kgf}\cdot\text{cm/cm}), \qquad F_b = 0.75\,(10.19716\,f_{y,\text{plate}})\ (\text{kgf/cm}^2)$$
- Required thickness & actual flexural stress:
  $$t_{\text{req}} = \sqrt{\frac{6M}{F_b}}\ (\text{cm}), \qquad \sigma_b = \frac{6M}{t^2}\ (\text{kgf/cm}^2)$$
- Pass condition: $A_{\text{net}} \ge A_{\text{req}}$ **and** $\sigma_b \le F_b$.

---

## 5. Facing Flexural Resistance (Temporary & Permanent)
**Source:** `calculateFacingFlexure(...)` in `src/utils/calculations.ts` (lines 245–281)  
**Reference:** AASHTO LRFD (2020) §11.12.6.2.2 & FHWA-NHI-14-007

- Factored head load: $T_{0,u} = \gamma_{p\text{-EV}}\,T_0\ (\text{kN})$
- Facing thickness in meters: $h = \text{thicknessMm} / 1000\ (\text{m})$
- Controlling reinforcement index ($a_{vn}, a_{vm}, a_{hn}, a_{hm}$ in $\text{mm}^2/\text{m}$):
  $$F = \min\left((a_{vn} + a_{vm})\frac{S_h\,h}{S_v},\ \ (a_{hn} + a_{hm})\frac{S_v\,h}{S_h}\right)\ (\text{mm}^2)$$
- Nominal flexural capacity:
  $$R_{FF} = 0.0038\,C_F\,f_y\,F\ (\text{kN})$$
  *(Note: When editing temporary shotcrete thickness in `FacingSection.tsx`, $C_F$ auto-updates: $2.0$ for $h \le 100\ \text{mm}$, linearly interpolated to $1.5$ at $150\ \text{mm}$, and $1.0$ for $h \ge 200\ \text{mm}$.)*
- Factored capacity & pass criterion ($\phi_{FF} = 0.90$ default):
  $$\text{CDR} = \frac{\phi_{FF} R_{FF}}{\max(T_{0,u}, 0.001)} \ge 1.0$$

---

## 6. Facing Punching Shear Resistance (Temporary & Permanent)
**Source:** `calculateFacingPunching(...)` in `src/utils/calculations.ts` (lines 290–321)  
**Reference:** AASHTO LRFD (2020) §11.12.6.2.2 & FHWA-NHI-14-007

- Effective punching perimeter diameter ($L_{PB} = B_{\text{plate}}/100$ in $\text{m}$, $h_c = h_{\text{facing}}/1000$ in $\text{m}$):
  $$D'_c = L_{PB} + h_c\ (\text{m})$$
- Concrete punching shear resistance:
  $$V_F = 330\sqrt{f'_c}\ \pi\,D'_c\,h_c\ (\text{kN}), \qquad R_{FP} = C_p\,V_F\ (\text{kN})$$
- Factored capacity & pass criterion ($\phi_{FP} = 0.90$ default):
  $$\text{CDR} = \frac{\phi_{FP} R_{FP}}{\max(T_{0,u}, 0.001)} \ge 1.0$$

---

## 7. Headed Studs Tensile Resistance (Permanent Facing)
**Source:** `calculateHeadedStuds(...)` in `src/utils/calculations.ts` (lines 328–358)  
**Reference:** AASHTO LRFD (2020) §11.12.6.2.3 (steel stud tension limit state)

- Single stud area & total stud steel area:
  $$A_{s,1} = \pi \left(\frac{d_{hs}}{20}\right)^2\ (\text{cm}^2), \qquad A_{s,\text{tot}} = N_H A_{s,1}\ (\text{cm}^2)$$
- Nominal & factored tensile resistance ($\phi_{FH} = 0.70$ for A307 / $0.80$ for A325 in UI):
  $$R_{FH} = \frac{A_{s,\text{tot}} \cdot 100 \cdot f_{y,hs}}{1000}\ (\text{kN}), \qquad \text{CDR} = \frac{\phi_{FH} R_{FH}}{\max(T_{0,u}, 0.001)} \ge 1.0$$
*(Limitation: Concrete breakout / cone pullout check is not included; see [Known Limitations](./limitations.md).)*

---

## 8. Soil Corrosiveness & Corrosion Protection Evaluation
**Source:** `evaluateCorrosionProtection(state)` in `src/utils/calculations.ts` (lines 364–455)  
**Reference:** AASHTO LRFD (2020) §11.12.8 & FHWA-NHI-14-007 §3.4

1. **Soil Non-Aggressiveness Criteria:**
   - $\text{pH}$ safe if $5.0 \le \text{pH} \le 10.0$
   - Resistivity safe if $\rho \ge 3000\ \Omega\cdot\text{cm}$
   - Chlorides safe if $\rho \ge 5000\ \Omega\cdot\text{cm}$ (waiver) **or** $\text{Cl}^- \le 100\ \text{ppm}$
   - Sulfates safe if $\rho \ge 5000\ \Omega\cdot\text{cm}$ (waiver) **or** $\text{SO}_4^{2-} \le 200\ \text{ppm}$
   - Organics safe if $\text{organicContent} \le 1.0\%$
   - Soil is classified **Aggressive** if any criterion fails.
2. **Temporary Walls (`designLife === 'temporary'`):**
   - Marked `isExemptTemporary = true`, `recommendedClass = 'None'`, `summaryStatus = 'Compliant'`.
3. **Permanent Walls (`designLife === 'permanent'`):**
   - `recommendedClass = isAggressive ? 'ClassA' : 'ClassB'`
   - `ClassNone` (bare tendon) is strictly `Non-Compliant`.
   - `ClassB` is `Compliant` only if soil is **Non-Aggressive**.
   - `ClassA` requires:
     - Duct wall thickness $t_{\text{duct}} \ge 1.0\ \text{mm}$ (PVC) or $\ge 1.5\ \text{mm}$ (HDPE)
     - Duct inside diameter $D_{\text{in}} \ge d_{\text{bar}} + 10\ \text{mm}$
     - Internal annular grout clearance $(D_{\text{in}} - d_{\text{bar}})/2 \ge 5.0\ \text{mm}$
   *(Note: `internalCentralizerSpacing`, `externalCentralizerSpacing`, `epoxyCoatingThickness`, `galvanizingWeight`, and `groutCoverClassB` are stored in `CorrosionInputs` and shown in CAD/UI/reports, but are not programmatically checked for pass/fail inside `evaluateCorrosionProtection`.)*

---

## 9. Overall System Compliance (`calculateAll`)
**Source:** `calculateAll(state)` in `src/utils/calculations.ts` (lines 460–583)

`isOverallPassed` evaluates to `true` only when:
- `tendon.isPassed` AND `pullout.isPassed` AND `plate.isPassed` AND `tempFlexure.isPassed` AND `tempPunching.isPassed` AND `corrosion.summaryStatus === 'Compliant'`, AND
- If `designLife === 'permanent'`: `permFlexure.isPassed` AND `permPunching.isPassed` AND `headedStuds.isPassed`.
