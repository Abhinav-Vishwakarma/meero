# Decision Log

| ID | Date | Title | Decision | Rationale | Ref |
|---|---|---|---|---|---|
| `DEC-001` | 2026-12-19 | Project identity: Meero | Official name is **Meero** (*Multi-source Evidence Evaluation and Risk Orchestration*), tagline *"Verify before you act."* | Explicit branding override replacing initial draft name. | `BRAND_GUIDELINES.md` |
| `DEC-002` | 2026-12-19 | AI provider & fallback gateway | Google Gemini (primary) + Groq (fallback) through Vercel AI SDK behind `packages/model-gateway`. | Resilient structured outputs with zero vendor lock-in; fallback only on eligible infra errors. | `ADR-0002` |
| `DEC-003` | 2026-12-19 | Swagger + Fumadocs | Use `@fastify/swagger` + `@fastify/swagger-ui` (replacing Scalar) and Fumadocs for public docs. | Interactive OpenAPI directly from Zod schemas; clean separation of public vs. internal docs. | `ADR-0003` |
| `DEC-004` | 2026-12-19 | Finalized design system & AI Elements | Dark/light tokens (`#49D8FF`, `#818CF8`, `#C084FC`, `#0B0D17`), Geist Sans/Mono, Lucide, 4px grid, Motion, AI Elements first. | Consistent Gemini-inspired conversational UX without custom-rebuilding chat primitives. | `DESIGN_SYSTEM.md` |
| `DEC-005` | 2026-12-19 | Modular monolith first | Single pnpm + Turborepo monorepo with strict package boundaries instead of microservices. | Fast iteration, low operational overhead, clean extraction path later. | `ADR-0001` |
| `DEC-006` | 2026-12-19 | Deterministic decision authority | LLM never decides permissions, monetary caps, policy publication, or final enforcement. | Mitigates prompt injection, hallucination, and authority impersonation. | `ADR-0004` |
