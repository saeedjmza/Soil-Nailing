# Engineering Validation Plan (v1.0)

## 1. Scope of Verification

This plan covers **all calculation routines currently implemented in `src/utils/calculations.ts`**:

| Test ID | Target Function (`src/utils/calculations.ts`) | Standard / Reference Basis | Verification Objective | Status |
| --- | --- | --- | --- | --- |
| `VV-01` | `calculatePreliminaryNailingEstimate` | FHWA-NHI-14-007 §5.2 & Coulomb $K_a$ ($\delta=0$) | Verify $K_a$ (vertical & battered/sloped cases), $\sigma_a$, $\sigma_{a,\text{adj}}$, preliminary $T_{\max}$, and $L, L_p$ bounds | Pending |
| `VV-02` | `calculateNailHeadTension` | Clouterre (1991) | Verify $T_0 = T_{\max}[0.6 + 0.2(\max(S_h,S_v)-1)]$ across $S_h, S_v \in [1.0, 2.5]\ \text{m}$ | Pending |
| `VV-03` | `calculateTendonCapacity` | AASHTO LRFD §11.12.6.1 | Verify $A_{s,\text{prov}}$, $A_{s,\text{req}}$, $T_u = \gamma_{p\text{-EV}} T_{\max}$, $\phi_T R_T$, DCR, and CDR across Grade 60/75/95/150 bars | Pending |
| `VV-04` | `calculatePulloutCapacity` | AASHTO LRFD §11.12.5.2 | Verify $R_{PO} = \pi D_D L_p q_u$, $\phi_{PO} R_{PO}$, and `PRESUMPTIVE_BOND_STRENGTHS` unit accuracy | Pending |
| `VV-05` | `calculateBearingPlate` | FHWA-NHI-14-007 & AISC ASD plate flexure | Verify $f_p = 0.7 f'_c$, $A_{\text{net}}$, $\text{kgf/cm}^2$ unit conversions, $M = q l^2/2$, $t_{\text{req}}$, and $\sigma_b \le 0.75 F_y$ | Pending |
| `VV-06` | `calculateFacingFlexure` | AASHTO LRFD §11.12.6.2.2 / FHWA GEC-7 | Verify governing directional factor $F$, $R_{FF} = 0.0038\,C_F\,f_y\,F$, and CDR for temporary & permanent facings | Pending |
| `VV-07` | `calculateFacingPunching` | AASHTO LRFD §11.12.6.2.2 / FHWA GEC-7 | Verify $D'_c = L_{PB} + h_c$, $V_F = 330\sqrt{f'_c}\pi D'_c h_c$, $R_{FP} = C_p V_F$, and CDR | Pending |
| `VV-08` | `calculateHeadedStuds` | AASHTO LRFD §11.12.6.2.3 (steel tension only) | Verify $R_{FH} = N_H A_s f_{y,hs}$ and CDR for A307 / A325 studs | Pending |
| `VV-09` | `evaluateCorrosionProtection` | AASHTO LRFD §11.12.8 / FHWA GEC-7 §3.4 | Verify `temporary` exemption, 5 chemical thresholds + $\rho \ge 5000$ waiver, Class A duct geometry & clearance, Class B rejection on aggressive soil | Pending |
| `VV-10` | `calculateAll` & `sndaFile.ts` | Internal integration & data round-trip | Verify `isOverallPassed` temporary vs. permanent gating and exact `.snda` export/import round-trip | Pending |

## 2. Out-of-Scope Checks (Not Implemented in v1.0)

The following checks are **explicitly excluded** from v1.0 validation because they do not exist in `src/utils/calculations.ts`:
- Global limit-equilibrium slip-surface stability (`FS` / Bishop / Janbu / Spencer)
- Seismic pseudo-static earth pressures ($k_h, k_v$)
- Groundwater hydrostatic pressures and seepage forces
- Headed-stud concrete cone breakout capacity (ACI 318 / AASHTO §11.12.6.2.3 concrete breakout)

## 3. Acceptance Tolerances

- **Numeric quantities** ($T_0$, forces, resistances, stresses, areas, thicknesses): within $\le \pm 0.5\%$ (accounting for rounding to 2–3 decimal places in returned objects).
- **Boolean pass/fail and compliance flags**: $100\%$ exact match on boundary cases and around $\text{CDR} = 1.000$.
- **Unit conversions**: Explicit verification of $\text{mm} \leftrightarrow \text{cm} \leftrightarrow \text{m}$, $\text{MPa} \leftrightarrow \text{kPa} \leftrightarrow \text{kgf/cm}^2$.
