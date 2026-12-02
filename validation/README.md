# Verification & Validation (V&V) Framework

> **Current Verification Status:** **Pending Independent Verification (`Not verified`)**  
> No benchmark results have been signed off or published yet. All calculation outputs should be independently hand-checked until verified benchmark records are recorded in this folder.

## Purpose

This directory establishes a transparent, reproducible verification process for **AASHTO & FHWA Soil Nail Design Suite v1.0** (`src/utils/calculations.ts`).

## Contents

| File | Description |
| --- | --- |
| [`validation-plan.md`](./validation-plan.md) | Structured verification matrix mapping every implemented function in `src/utils/calculations.ts` to reference standards and pass criteria |
| [`benchmark-template.md`](./benchmark-template.md) | Standard markdown template for specifying a reproducible test case (`.snda` fixture, inputs, reference equations, expected values) |
| [`results-template.md`](./results-template.md) | Blank execution report template for recording actual software outputs vs. independent reference calculations |

## How Contributors Can Run & Submit Validation Cases

1. Copy [`benchmark-template.md`](./benchmark-template.md) to define a new benchmark (for example, reproducing internal checks from *FHWA-NHI-14-007 Chapter 5 / Appendix B* or an independent textbook/hand calculation).
2. Run the exact input dataset in the application (or save the input as an `.snda` scenario file).
3. Copy [`results-template.md`](./results-template.md), fill in observed values **directly from running the software**, compute exact relative differences, and attach calculation sheets in a Pull Request.
4. Do **not** fabricate, round artificially, or mark a check `PASS` without independent calculation evidence.
