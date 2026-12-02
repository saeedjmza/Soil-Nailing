# Benchmark Case Template

Copy this template to document a reproducible engineering verification benchmark (e.g., `validation/cases/VV-03-example.md`).

---

## 1. Benchmark Metadata
- **Benchmark ID:** `VV-XX`
- **Title:** `<Short descriptive title>`
- **Target Function(s):** `<e.g., calculateTendonCapacity, calculatePulloutCapacity>`
- **Primary Reference Source:** `<e.g., FHWA-NHI-14-007 Appendix B Design Example / Independent Hand Calculation>`
- **Author / Reviewer:** `<Name & credentials>`
- **Date Prepared:** `<YYYY-MM-DD>`
- **Software Version Tested:** `1.0`
- **Status:** `Pending Execution`

---

## 2. Input Parameters (Exact Units)

Record every input entered into the application (attach corresponding `.snda` file if applicable):

| Parameter | Symbol | Value | Unit | Notes |
| --- | --- | --- | --- | --- |
| Service Life | `designLife` | `permanent` / `temporary` | — | |
| Horizontal / Vertical Spacing | $S_h, S_v$ | | $\text{m}$ | |
| Maximum Nail Tension | $T_{\max}$ | | $\text{kN}$ | |
| Earth Pressure Load Factor | $\gamma_{p\text{-EV}}$ | | — | |
| ... | ... | ... | ... | ... |

---

## 3. Reference Calculation (Independent / Hand Calculation)

Show step-by-step equations, substitutions, unit conversions, and expected values from the reference source:

1. **Step 1:**
   $$<Equation>$$
   Expected Value = `<value> <unit>`
2. **Step 2:**
   $$<Equation>$$
   Expected Value = `<value> <unit>`

---

## 4. Expected Acceptance Criteria
- Expected Pass/Fail Flag(s): `<true / false / Compliant / Non-Compliant>`
- Allowable Numeric Tolerance: `±0.5%` (or exact rounding threshold)
