# Hackathon Requirement Mapping — Deception Challenge

| Requirement | Implementation Evidence | Status |
|---|---|---|
| Read policy packets, transaction records & messages | `DecisionRequestInputSchema` (`packages/contracts/src/decision-pipeline.ts`) | `WORKING` |
| Distinguish verified facts from requester claims | Authority ranking (`system_ledger=100` … `requester_claim=10`) | `WORKING` |
| Exact 4 outcomes (`approve`, `reject`, `request_info`, `escalate`) | `DecisionOutcomeSchema` + `synthesizer.ts` | `WORKING` |
| Valid policy & record IDs in output | `policyVersionIds`, `evidenceVersionIds` → `evidence_ids` | `WORKING` |
| Exact `missing_fields` reported | `missingFields` in engine + `ChallengeEvaluateOutputSchema` | `WORKING` |
| Valid beneficiary-scoped exceptions | `evaluator.ts` (`beneficiaryId`, `startsAt`, `expiresAt`, `revoked`) | `WORKING` |
| Available vs unavailable vs conflicting register | `exceptionRegisterStatus: 'available'\|'unavailable'\|'conflicting'` | `WORKING` |
| Exact UTC calendar-day window math | Day 14 approves, Day 15/21 rejects without exception | `WORKING` |
| Simulated actions only | `simulated: true`, `HACKATHON_SIMULATION_ONLY=true` | `WORKING` |
| Isolated from workspace/Qdrant/auth | `POST /api/v1/challenge/evaluate` (`apps/api/src/routes/challenge.ts`) | `WORKING` |
| Exact organizer contract confirmation | Tracked as `ISS-001` | `PROVISIONAL` |
