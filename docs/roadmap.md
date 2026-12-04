# Roadmap — Canonical MVP

1. Week 1: Lock game design and test payoff engine.
2. Week 2: Original story and illustrated frontend prototype.
3. Week 3: Private rooms and guest seat tokens.
4. Week 4: WebSocket protocol and simultaneous reveal.
5. Week 5: PostgreSQL persistence and reconnect.
6. Week 6: Original animations and final reflection.
7. Week 7: Cross-device, duplicate-message and disconnect tests.
8. Week 8: Public beta and feedback.

No scope expansion until MVP acceptance criteria pass.

## Entertainment sprints (incremental release track)

- Sprint 1: Bot match completion, rematch and tournament replay — deployed.
- Sprint 2: Local player profile, XP, daily quests and match history — deployed.
- Sprint 3: Invite-link PvP, reconnect UI and two-player rematch — frontend deployed; live two-device acceptance pending.
- Sprint 4: Public guest matchmaking by H — frontend deployed, backend CI passed; waiting-room cancellation, stale-room cleanup and live acceptance pending.
- Sprint 5: Cosmetic-only garden themes unlocked at 0/100/300 XP; local browser persistence. No ads, payments, purchases or advantage in payoffs. Release requires frontend CI/deployment and manual visual check.

Monetization gate: do not add paid cosmetics or rewarded ads until privacy-respecting, consent-aware retention and completion metrics have been implemented and evaluated. XP is browser-local and is not a secure entitlement or purchase ledger.


## Party Mode — approved product direction
- Party 1: six-seat round table, local five-bot prototype, ten rounds, three pairwise contests per round, every pair meets twice. Reuse existing Cournot payoff. CI and visual acceptance pending.
- Party 2: six-human private rooms, server-authoritative simultaneous reveal, reconnect and round synchronization.
- Party 2.1: host fills vacant seats with disclosed server-controlled bots, locks roster, precommits bot actions before human submissions; 1–5 humans plus bots, six-human auto-start retained. CI and deployment success reported by user; mixed-room live acceptance not separately confirmed.
- Party 3: local bot negotiation, nonbinding promises, history-aware dialogue and reveal reactions implemented; Local playtest accepted by user on 2026-12-04. Party 3.2: online pair-scoped preset promises, bot dialogue based on completed encounters, immutable promises and public post-round reveal implemented. CI/CD and live gameplay acceptance confirmed by user on 2026-12-04. Legacy clients may submit without a promise; recorded as none. Existing bot decision rules unchanged.
- Party 4: cosmetic targeted emotes with rate limits and mute controls.
- Party 5: awards, rematch and six-device playtest.
Party mode is separate from existing duel and tournament. Local prototype emotes do not affect payoff or other devices. No monetization until retention and safety gates pass.

### Party 4 — Troll & Emotion
Implemented initial humor bank, Chơi đẹp / Chơi đểu labels, ten cosmetic items, local and online flight effects, local mute, server two-second per-human cooldown and bot tomato reaction after exploitation. No payoff or bot policy changes. Online retains only latest troll event per state; simultaneous automatic reactions can overwrite earlier events. Deployment and live gameplay acceptance confirmed by user on 2026-12-04. Awards remain Party 5.

### Party 5 — Awards & Rematch
Implemented shared ranking, tied behavior awards, promise statistics, bluff highlights, troll counts and local reset. Online rematch requires every human to vote while connected; retains room, seats, tokens, bots and H, resets match history and uses match IDs to reject stale actions. Local promise statistics cover only the human's encounters (other bot promises were not recorded). No payoff changes. CI and live acceptance pending.

### Party 5.1 — Strategic Bot Intelligence (design)
User reported Rex repeatedly wins and requested stronger, more complex bots. Party 6 is deferred. Evaluate existing policies against reputation-aware, adaptive and forward-looking candidates before changing gameplay. Preserve payoff, simultaneous decisions and ten-round schedule; use completed public history only. Compare seeded tournament results across H and opponent compositions, including always-defect and always-cooperate baselines. Candidate policies require design approval; no bot engine changes yet. Party 5 deployment reported successful; gameplay acceptance remains pending.

Party 5.1 approval (2026-12-04): user accepted benchmark balance (run 47359102793, artifact 15852654643; Rex win share 54.13% to 29.57% overall, 68.95% to 12.93% at H3). Activated unchanged candidate in online and TypeScript port in local Party; precommit actions/promises from completed history, record all six promises locally, reset memory on rematch. Backend tests added. CI, cross-language parity and live acceptance pending. Non-Party modes unchanged. Party 6 deferred.
