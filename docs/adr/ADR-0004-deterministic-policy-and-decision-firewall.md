# ADR-0004: Deterministic Policy Evaluation & Decision Firewall Boundary

- **Status:** Accepted
- **Date:** 2026-12-19

## Context
LLMs are susceptible to prompt injection, persuasive wording, hallucinated authority, and floating-point mistakes when evaluating financial or policy-controlled requests.

## Decision
Separate LLM tasks (intent/claim extraction, safe explanation drafting) from binding authority. Enforce policy resolution, authority ranking, minor-unit monetary checks, conflict detection, missing-information handling, permissions, approval limits, and separation of duties strictly inside deterministic domain packages (`policy-engine`, `risk-engine`, `decision-engine`, `authorization`, `approval-engine`).

## Consequences
- **Positive:** Auditable, reproducible, testable decisions (`approve`, `reject`, `request_info`, `escalate`) resistant to prompt injection and authority impersonation.
- **Negative:** Policy rules must be modeled cleanly as structured data rather than arbitrary free-form prose alone.
