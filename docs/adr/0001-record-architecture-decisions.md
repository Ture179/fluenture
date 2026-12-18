# 0001. Record architecture decisions

- Status: Accepted
- Date: 2026-12-18

## Context

Fluenture is built by a single developer with an AI coding assistant. Decisions about stack, data model and public APIs are hard to reverse, and the reasons behind them are easy to forget. Without a written record, a later change can undo a decision without knowing why it was made.

## Decision

We record every significant or hard-to-reverse decision as an Architecture Decision Record (ADR) in `docs/adr/`.

- One file per decision, named `NNNN-short-title.md`, numbered in order and never renumbered.
- Each ADR has: Status, Date, Context, Decision, Alternatives considered, Consequences.
- Status is one of: Proposed, Accepted, Superseded by NNNN, Deprecated.
- An accepted ADR is not edited to change its decision. A new ADR supersedes it, and the old one is marked as superseded.
- ADRs are written in English and merged through a Pull Request like any other change.

A decision needs an ADR when it affects the stack, the data model, a public API or contract, security, or is otherwise expensive to change later.

## Alternatives considered

- **No written record**: fastest, but decisions get lost and re-discussed.
- **Decisions inside the product spec**: mixes "what" with "how", and the spec gets noisy.

## Consequences

- Small overhead per decision.
- The AI assistant and future contributors can read why things are the way they are before proposing changes.
