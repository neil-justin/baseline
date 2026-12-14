# ADR 0007 — Interest-first v2: O*NET content, no competency assessment

Date: 2026-12-14 · Status: ACCEPTED (user decisions 2026-12-14; API key verified live) · Supersedes: 0001, 0002, 0004, 0005 where they describe the competency index, PSOC catalog, and snapshot-only runtime.

## Context

The v1 product measured a five-channel Career Readiness Index, with ES (30) fed by a hand-authored NACE competency instrument. The user's stated flow is simpler:

```
sign in → interest profiler → resources to fill gaps → resume/cover letter
```

External sourcing was the driving requirement. The search established:

- No free external API measures workplace competencies. Vendors sell them; NACE publishes a framework, not items.
- No free external API serves skill-check questions.
- O*NET Web Services covers occupations, skills (including Technology Skills), interests, and the Interest Profiler (30/60 items, official scoring, career matching). Key required.
- Coursera's catalog API is keyless but exposes no search endpoint, no skill tags, and no completion data.
- IPIP, Traitify, trivia APIs measure traits, interests, or trivia — not competencies.

The competency assessment is therefore removed, and the index is rebuilt around data that external sources can actually supply.

## Decision

### Flow

1. Sign in (Supabase auth, unchanged).
2. O*NET Interest Profiler, Mini-IP 30-item form (60-item available).
3. O*NET occupations matched to the RIASEC profile, job zones 3–4.
4. Student picks one target occupation (O*NET-SOC).
5. O*NET Technology Skills for that occupation become the hard-skill set.
6. Gap = hard skills with no completed resource.
7. Resources per gap skill from the cached Coursera catalog, matched deterministically.
8. Student marks a resource complete (self-reported).
9. Resume and cover letter checked against the target's hard skills. Check-only; never written.

### Score (100)

| Channel | Weight | Measure |
|---|---|---|
| Skills | 45 | percentage-weighted closed hard skills ÷ total (equal weight where O*NET prints none) |
| Materials | 30 | resume 15 + letter 10 + presence 5, check-only |
| Fit | 15 | O*NET's own `fit` label: Best 15 · Great 10 · Good 5 |
| Clarity | 10 | profiler completed 4 + target chosen 6 |

Soft skills (O*NET Basic/Cross-functional Skills, Work Styles) are displayed on the career detail as role expectations. They are not scored, not gap-tracked, and get no course recommendation.

### Sourcing

- O*NET Web Services (v2, `api-v2.onetcenter.org`, `X-API-Key`, O*NET 31.0) is the runtime source for interest items, scoring, matched careers, technology skills, and soft-skill requirements.
- Hard skills are the Technology Skills examples, including `example_more`; each carries its category, `in_demand` flag, and employer `percentage` where O*NET prints one.
- Coursera's catalog is cached locally (metadata only) and refreshed on a release cadence; matching is BM25 over title×3 + description×1, plus provider/workload priors and a threshold. ESCO alt-labels supply synonyms. Below threshold → "no verified resource found", never a padded match.
- Resources are only recommended for hard skills.

### Releases

Pinned releases, per ADR 0004's fairness rationale:

- A `catalogRelease` carries source version, fetch date, skills, and matches.
- New students start on the current release; existing students keep theirs until an explicit migration.
- Migration remaps removed skill IDs and preserves every evidence row. Nothing is deleted.
- A refresh produces a reviewable diff before it becomes a release.

### Removed

- NACE instrument, assessment pages/routes/state, ES channel, competency copy, canon scores.
- The 36-role PSOC catalog, PSF/TESDA extracts, DOLE demand, CHED degree maps.
- Goals and the stage-one plan (resources now serve that role).

### Kept

- Supabase auth and the student-state store seam.
- The counselor admin roster and audit queue.
- Credential records. Their declared-skill vocabulary now references O*NET hard skills, not `catalog.ts` names; existing rows need a mapping pass.
- Resume, cover-letter, and presence checks.

## Consequences

- The PH-grounding claim is retired. The catalog becomes US O*NET occupations; PH-specific demand, degree mapping, and taxonomy no longer appear.
- The demo can no longer run offline. Interest, careers, and skills all require network; Coursera too.
- The Skills channel rests on self-marked completion — an honour-system claim, documented as such. No verification state exists for skills.
- The score is a formative alignment/progress indicator; Fit at 15 is deliberately capped so it cannot be read as a prediction.
- O*NET terms (CC BY 4.0 attribution) and rate limits must be observed; Coursera catalog usage terms need review.

## Open items

- Resource-match threshold, provider prior list, and the alias/override policy.
- Hard-skill display subset: all Technology Skills examples, or only `in_demand` ones.
- Mapping existing credential rows from retired catalog skill names to O*NET hard skills.
- O*NET Terms of Service and attribution wording before the first production commit.
