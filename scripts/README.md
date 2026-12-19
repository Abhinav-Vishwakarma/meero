# Scripts Directory

Reserved for repository automation, verification, and maintenance scripts introduced in Phase 1+.

Planned scripts (`MEERO-002`+):
- `check-boundaries` — enforce DAG and no circular imports (`DEPENDENCY_RULES.md`).
- `check-docs-links` — verify internal markdown links and prevent legacy draft name/Scalar regressions.
- `smoke-blomp` — verify Blomp S3-compatible path-style operations and presigned URL behavior.
- `seed-demo` — idempotently seed fictional data strictly into the isolated demo organization (`is_demo = true`).
