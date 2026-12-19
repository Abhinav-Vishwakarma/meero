# ADR-0002: Provider-Agnostic Model Gateway (Gemini Primary, Groq Fallback)

- **Status:** Accepted
- **Date:** 2026-12-19

## Context
Relying directly on a single AI provider inside domain logic creates vendor lock-in and outage risk during live demos and automated hackathon evaluation.

## Decision
Isolate all LLM access behind `packages/model-gateway` using the **Vercel AI SDK**, configured with **Google Gemini** as primary provider and **Groq** as automatic fallback. Trigger fallback **only** on eligible provider failures (rate limits, timeouts, transient `5xx` outages). Preserve identical Zod schema validation, authorization checks, and telemetry on both paths.

## Consequences
- **Positive:** High availability during provider rate limits/outages, unified usage/cost tracking, clean provider swap path.
- **Negative:** Requires capability flags (structured output, streaming) and fallback-path tests.
