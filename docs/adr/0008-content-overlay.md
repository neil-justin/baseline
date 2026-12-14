# ADR 0008 — Content overlay: PSOC roles, O*NET skills, Coursera resources

Date: 2026-12-14 · Status: ACCEPTED (user directive: "careers should be the 36 ph roles and their skills should be what o*net gives and the resource should be what coursera gives") · Amends ADR 0005 (O*NET-first skills) and ADR 0004 (pinned releases).

## Context

The v2 experiment replaced the v1 student UI and the PSOC catalog. That was reverted. On the recovered v1 app, the original data problem remains: role skills and learning resources are hand-authored fixtures.

The user's model is explicit:

- careers stay the **36 Philippine PSOC roles** with their PH metadata;
- each role's **skills come from O*NET**;
- each skill's **resource comes from Coursera**;
- the v1 UI stays.

## Decision

Two pinned overlays are generated and committed:

1. `lib/fixtures/catalog-skills.json` — for 34 of 36 roles, the role's `skills` array is replaced by the mapped O*NET occupation's hot technologies: top 15, deduped, ordered by employer percentage. Tier = `core` when O*NET marks it in demand, else `secondary`. `sourceTag` = `O*NET`. The two roles with no honest O*NET equivalent (`ccqa`, `treasury`) keep their PSOC maps.
2. `lib/fixtures/resources-onet.json` — one Coursera course per overlaid skill per role, emitted in the v1 `Resource` shape (`careerId`, `skillsAddressed`, `provider`, `url`, `cost`, `access`, `form`, `pick`). The first match per skill is marked `pick: true`.

Generation scripts:

- `scripts/sync-onet-skills.ts` (career → SOC map inside the script, reviewed)
- `scripts/sync-onet-resources.ts` (Coursera matcher over the skill snapshot)

Runtime never calls O*NET or Coursera for these rows; the app reads the committed snapshots, per ADR 0004/0005.

## Consequences

- Career names, tracks, demand lines, degree maps, and PSOC codes stay PH-grounded; only the skill rows and their resources are external.
- The v1 Plan works without markup changes: it resolves resources by `careerId` + `skillsAddressed`.
- 449 of 510 career-skill pairs have a course match; the other 61 show the honest "No learnable resource vetted for this skill yet" state.
- Coursera rows are catalog matches, not individually re-vetted. `cost: "free"` / `access: "account"` assume Coursera audit; certificate costs and per-course availability are not verified. This is a recorded trust gap.
- The resume/letter synonym map is keyed to retired PSOC names. O*NET skill names fall back to exact-phrase matching, so keyword coverage is weaker until aliases are added.
- Refreshing is release work: re-run both scripts, review the diff, commit.

## Open

- Map/vet the 61 unmatched skills or accept the honest empty state.
- Add O*NET alias handling to the resume synonym fallback.
- Review the 34-role SOC map; `sales`, `fas`, `ba`, `desk` were judgment calls.
- Decide whether Coursera cost/access must be verified per course before the Plan claims "free".
