# AI Pipeline & Provider Routing

## Model Priority & Fallback Strategy

Implemented in `packages/model-gateway/`:

1. **Primary Generative Chain:** `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `openai/gpt-oss-120b` → `qwen/qwen3.8-27b` → `openai/gpt-oss-20b`.
2. **Advisory Semantic Evaluation:** `gemini-decision-2` (official keyed `questions` schema, `noul`/`choice`/`score`, `0` output tokens, feature-flagged optional).
3. **Embeddings:** `gemini-embedding-2` (768-dim MRL, auto-renormalized).
4. **Prompt Guard:** Optional `meta-llama/llama-prompt-guard-2-86m`.

```mermaid
flowchart LR
  IN["Request"] --> PG["Optional Prompt Guard"]
  PG --> ROUTER["Quota-Aware Router\n(Circuit Breaker + Retry-After)"]
  ROUTER --> G1["Gemini Flash Lite Chain"]
  G1 -->|429/5xx/Timeout| GR["Groq Fallback Chain"]
  G1 & GR --> VAL["Strict Zod Validation"]
  VAL --> DET["Deterministic Decision Engine\n(Final Authority)"]
```

## Security & Determinism Rules
- Model probabilities from `gemini-decision-2` are **advisory signals only** — never treated as verified facts.
- Fallbacks never retry merely to obtain a different policy decision.
- All untrusted text is wrapped in `<untrusted_data>` delimiters.
- Complete provider exhaustion fails closed (`ALL_MODELS_EXHAUSTED`) without fabricating decisions.
