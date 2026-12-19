# Coding Standards

## 1. TypeScript & Language Rules

- **Strict mode everywhere:** `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, `exactOptionalPropertyTypes: true` (where practical).
- **No unsafe `any`:** Forbidden except at an unavoidable external boundary with explicit comment and immediate Zod narrowing.
- **No unchecked assertions or `!`:** Avoid `as Type` and non-null assertions (`value!`). Prefer type guards and Zod parsing.
- **Explicit return types** on exported package APIs and public functions.
- **Composition over inheritance:** Small, focused functions and modules over class hierarchies.

## 2. Structure & Style

- One cohesive concern per file; export public symbols from `src/index.ts`.
- Keep functions small and readable; avoid speculative abstractions and premature generics.
- **No generic utility dumping grounds** (`utils.ts`, `helpers.ts`). Name files after the domain concept (e.g., `currency.ts`, `policy-resolver.ts`).
- Prefer `const`, immutable updates, and explicit error returns or typed domain errors.
- Never leave dead code, commented-out blocks, or empty `catch` blocks.

## 3. Git & Phase Workflow

- Branch from `main` using descriptive prefixes (`feat/`, `fix/`, `chore/`, `docs/`, `test/`).
- Use **Conventional Commits**:
  - `chore(repo): establish modular engineering foundation`
  - `feat(auth): integrate Clerk and scoped authorization`
  - `feat(ai): implement Gemini gateway with Groq fallback`
  - `feat(engine): implement evidence-backed decision evaluation`
  - `feat(chat): add streaming assistant and agent activity timeline`
  - `feat(docs): integrate Fumadocs and Swagger API reference`
  - `test(security): add adversarial and tenant isolation tests`
- Do **not** commit or push automatically without explicit user approval.
