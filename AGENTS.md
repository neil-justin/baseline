# Project instructions

## Local overrides

If `AGENTS.local.md` exists in the repo root, read and follow it before acting. It is
gitignored.

## Commits

- Atomic: one logical change per commit. Scaffold, implementation, and docs
  land separately. If a commit needs two types, split it.
- Conventional Commits 1.0.0: https://www.conventionalcommits.org/en/v1.0.0/
  `<type>[optional scope]: <description>`, e.g. `feat(slot-search): add date filter`.
- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`,
  `chore`, `revert`.
- Breaking change: `!` before the colon and/or a `BREAKING CHANGE:` footer.
- Description: imperative, lowercase, no trailing period. Body only when the why is
  not obvious.

## Dependencies

- Install the latest stable release. Do not reach for a pre-release, beta, or RC
  version unless the task needs one; say why in the commit body when it does.
- A version already pinned in the manifest stays pinned. Do not downgrade it to
  satisfy the rule above.
- New dependency: confirm it is needed before adding it. Prefer the standard
  library, then something already installed.

## Design

From *A Philosophy of Software Design* (Ousterhout). These constrain where code
goes, not how much of it to write.

- Prefer one module with a small interface over several thin ones. A wrapper or a
  getter that only re-exposes its inner call is not worth its layer; delete it.
- Each module owns a design decision. If two modules must agree on the same detail,
  the boundary is wrong; move the detail to one of them.
- Do not add a parameter or option to dodge a decision. Pick the behavior. Add a
  parameter only when a caller needs different behavior today.
- Define the error away: make the bad case unrepresentable, or return a benign
  result. Throw only for programmer error or unrecoverable state.
- Write the interface comment before the code: one sentence saying what the module
  guarantees and why. If it needs a paragraph, the interface is too complicated.
- Obvious beats clever: precise names, one pattern used everywhere, no one-liners
  that need decoding.

## Behavioral testing

Tests describe what the code does for a caller, not how it is built. The same rules
apply to unit and integration tests; only the surface changes.

| | Surface | Runs |
|---|---|---|
| Unit | exported functions, hooks, components, route handlers | in-process, fast |
| Integration | HTTP endpoints, database, rendered pages | real or containerized dependencies |

- Test the public surface only. Private state or a helper reached around the
  interface means the test is aimed at the wrong thing.
- One behavior per test, named as the guarantee:
  `'excludes booked slots for a date'`, not `'test filter 2'`. A failure should read
  as a broken rule.
- Arrange, act, assert in that order. No assertions in setup, fixtures, or helpers.
- Assert only what a caller observes: return values, status codes, response bodies,
  rendered output, persisted rows. Not call counts, private fields, or console text.
- Mock only boundaries the project does not own: clock, network, email, database,
  payment. Never mock project modules; use the real one.
- Cover the edges alongside the happy path: empty input, midnight and day
  rollover, the error case, and the filter that matches nothing.
- Deterministic and independent: fixed clock and seeds, no shared mutable state,
  no reliance on test order.
- Integration tests own their data: set up and tear down rows they create, never
  depend on seed data another test can change.
- Every bug fix ships with a test that fails before the fix. Do not weaken an
  assertion to make a test pass.
- Run the full suite before saying done. A skipped test is not a pass.
- Delegate test-only work to the `behavior-tester` subagent (`.opencode/agents/behavior-tester.md`).
  It may edit test files and run the suite, not change `app/`, `lib/`, or `components/`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
