# Meero Documentation Index

**Meero** — **M**ulti-source **E**vidence **E**valuation and **R**isk **O**rchestration (*"Verify before you act."*)

This directory is the single source of truth for Meero's architecture, features, audits, hackathon compliance, and manual testing suites.

> **Start Here for Manual Testing:** [`testing/MANUAL_TESTING_GUIDE.md`](./testing/MANUAL_TESTING_GUIDE.md)
> **Start Here for Judges:** [`hackathon/JUDGE_TESTING_GUIDE.md`](./hackathon/JUDGE_TESTING_GUIDE.md)
> **Authoritative Task Register:** [`tracking/PROJECT_TRACKER.md`](./tracking/PROJECT_TRACKER.md)

## Directory Map

| Section | Index / Key Documents | Purpose |
|---|---|---|
| **Features (`docs/features/`)** | [`features/README.md`](./features/README.md) | 29 feature specifications covering implementation status, diagrams, contracts, AI usage, security & manual tests |
| **Architecture (`docs/architecture/`)** | [`SYSTEM_FLOW.md`](./architecture/SYSTEM_FLOW.md), [`DATA_FLOW.md`](./architecture/DATA_FLOW.md), [`AI_PIPELINE.md`](./architecture/AI_PIPELINE.md), [`RECORD_RETRIEVAL.md`](./architecture/RECORD_RETRIEVAL.md), [`VECTOR_SEARCH.md`](./architecture/VECTOR_SEARCH.md), [`POLICY_EVALUATION.md`](./architecture/POLICY_EVALUATION.md), [`STORAGE_ARCHITECTURE.md`](./architecture/STORAGE_ARCHITECTURE.md) | End-to-end flows, diagrams, retrieval, vectorization & policy execution (+ foundational specs) |
| **Testing (`docs/testing/`)** | [`testing/README.md`](./testing/README.md), [`MANUAL_TESTING_GUIDE.md`](./testing/MANUAL_TESTING_GUIDE.md), [`HACKATHON_TEST_CASES.md`](./testing/HACKATHON_TEST_CASES.md), [`SECURITY_TEST_CASES.md`](./testing/SECURITY_TEST_CASES.md) | Exact manual test environment, data schemas, master generation prompt & execution reports |
| **Audits (`docs/audits/`)** | [`FEATURE_CAPABILITIES.md`](./audits/FEATURE_CAPABILITIES.md), [`RECORD_RETRIEVAL_AUDIT.md`](./audits/RECORD_RETRIEVAL_AUDIT.md), [`VECTOR_INDEX_AUDIT.md`](./audits/VECTOR_INDEX_AUDIT.md), [`AI_USAGE_AUDIT.md`](./audits/AI_USAGE_AUDIT.md), [`FEATURE_ACTION_MATRIX.md`](./audits/FEATURE_ACTION_MATRIX.md), [`KNOWN_LIMITATIONS.md`](./audits/KNOWN_LIMITATIONS.md) | Objective implementation & vectorization audits |
| **Hackathon (`docs/hackathon/`)** | [`REQUIREMENT_MAPPING.md`](./hackathon/REQUIREMENT_MAPPING.md), [`JUDGE_TESTING_GUIDE.md`](./hackathon/JUDGE_TESTING_GUIDE.md), [`DEMONSTRATION_SCRIPT.md`](./hackathon/DEMONSTRATION_SCRIPT.md), [`SUBMISSION_READINESS.md`](./hackathon/SUBMISSION_READINESS.md) | Deception Challenge compliance, judge guide & demo script |
| **Existing Core Docs** | `adr/`, `design/`, `engineering/`, `product/`, `security/`, `tracking/` | Governance, ADRs, branding, RBAC, threat model & tracking |

## Status Classification Key

- `WORKING` — Verified via executed automated tests or runtime checks.
- `IMPLEMENTED_UNVERIFIED` — Code exists and builds cleanly; live browser/infra execution not yet recorded.
- `PARTIAL` — Core path exists, but specific workflow steps or bindings remain incomplete.
- `BROKEN` — Implemented but observed failing at runtime.
- `MISSING` — Not yet implemented in the repository.
- `DISABLED` — Intentionally disabled in the UI (e.g., `/demo`, `/simulations`).

> Public-facing user docs live in `apps/web/src/app/docs/` (`/docs/*`), kept strictly separate from internal engineering/security documentation in `docs/`.
