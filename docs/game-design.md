# Game Design — Canonical Human Axelrod–Cournot MVP

## Research basis
Vo and Luu (2026), *Economic Incentives and Behavioral Strategy Performance in an Axelrod–Cournot AI Adoption Tournament*, Section 2.1. This website collects free human decisions; it does **not** implement or reproduce the seventeen behavioral strategies or tournament results.

## Economic rules
Two human firms (Milo A and Luna B) simultaneously choose C = no AI subscription (N), shown to players as **Đồng lòng**, or D = subscribe to AI (I), shown as **Âm thầm**. These are narrative labels only; the economic actions and formula do not change. For each move:
- m = 8, d = 1, F = 10; H is an integer 1–6 selected by the host before room creation and fixed for all 10 rounds.
- x_i = 1 if D, otherwise 0.
- Payoff_i = H * (m + 2*d*x_i - d*x_j)^2 / 9 - F*x_i.
- R = 64H/9; S = 49H/9; T = 100H/9 - 10; P = 9H - 10.
- Each move represents H operating periods; F is paid once per move, not per operating period. Stage payoff is rounded to the nearest integer before recording and accumulation; this is a game adaptation, whereas the paper reports unrounded analytical values.
- H=3,4 satisfy strict PD and 2R>T+S. H=5 satisfies strict PD only. H=1,2,6 are not strict PD at this baseline.
- This is a Cournot-equilibrium payoff adapter, not a separate quantity-choice simulator.

## Human versus bot mode
A third, explicitly labeled mode lets one human control Milo (A) against Luna (B), a disclosed algorithmic opponent. The player selects one of four computer opponents identified by neutral character names (Nori, Pip, Rex, Kiko); the UI discloses that the opponent is computer-controlled but does not disclose its strategy before or during play. For reproducibility, the internal mapping is Nori = Random, Pip = Always Cooperate, Rex = Always Defect, Kiko = Tit-for-Tat. The strategies are: Random (independent 50/50 C/D), Always Cooperate (always C), Always Defect (always D), and Tit-for-Tat (C first, then repeat the human's previous action). The bot's choice is made after the human clicks but depends only on its predefined rule and previous completed rounds, never on the human's current choice. Both choices are revealed together. The bot mode runs locally in the browser and does not use a multiplayer room or persist results. It shares the existing 10-round Cournot payoff calculation, integer rounding, H selection, and winner/loser expressions. This is a distinct human-versus-algorithm experiment, not a recreation of the manuscript's full 17-strategy tournament.

## Full five-participant round-robin tournament
The local tournament includes one human (Milo) and four computer opponents (Nori, Pip, Rex, Kiko). Each distinct pair plays exactly one 10-round match at the same fixed H, giving 10 matches and 100 total match-rounds. The human manually plays four 10-round matches. On completion, the six bot-versus-bot matches are simulated automatically using the unchanged bot strategies and Cournot stage payoff formula, with integer rounding. Each bot makes its decision using only its own previous match history and not the other bot's current action. Tit-for-Tat uses the previous action of its current opponent, correctly reversing perspective when assigned to the second seat. Histories reset for each new match.

The final ranking orders the five participants by total cumulative payoff from their four matches (40 rounds each). A 5x5 directed payoff matrix shows the row participant's 10-round cumulative payoff against the column participant; the diagonal is not played. The ten individual match totals are also displayed. Random Bot uses fresh unseeded randomness, so rankings may vary between tournaments. The tournament remains client-side and ephemeral; no database or research archive is implemented. These are descriptive single-tournament results, not statistically robust strategy comparisons.

## Multiplayer behavior
Exactly two humans on different devices; six-character private room code and per-seat token. First valid decision per round is immutable; each action remains secret until both submit. Server computes both payoffs and advances the round. The server exposes the room's locked H, parameters, payoff matrix, history and cumulative scores. Refresh reconnects using the saved seat token.

## Narrative and presentation
Two competing firms decide whether to subscribe to cost-reducing AI. Tutorial explains H, subscription fee and simultaneous choices. Lobby displays the selected payoff matrix and allows H selection before creating a room. Gameplay reports profit per round and cumulative profit. Character expressions react to observed payoff comparisons: higher payoff = smug grin, lower payoff = furious expression, tie = thinking/neutral. Final character expressions compare cumulative profits. The expressions are cosmetic and do not affect choices or rewards. Final screen reports AI-use counts and all 10 round outcomes. The one-device local demo remains exploratory and does not provide independent secrecy.

## Data and limitations
The backend keeps room histories in memory only; a restart erases rooms. No database or durable research export is implemented. The prototype must **not** be presented as an approved human-subject research protocol or durable research dataset. No player demographics or identifying information are collected. Formal human-subject research requires consent, privacy safeguards, sampling and preregistered analyses as applicable.

## Source consistency note
The manuscript's Table 2.1 H=4 S and P entries conflict with its Section 2.1 formulas. This implementation follows the derived formulas (S=196/9=21.7778; P=26), consistent with later direct-match calculations.


## Party — social strategy and betrayal (product direction, 2026-12-04)
The user approved the entertainment direction after enjoying deceiving and betraying bots. Preserve the existing payoff adapter, fixed H per match, integer rounding, ten rounds and six-seat schedule (three pairs per round, every pair meets twice). Existing duel and tournament modes remain separate. Party is entertainment, not a research protocol.

### Proposed experience
- Six seats, one to six humans with disclosed bots filling vacant seats; private room host starts the match and locks the roster. Local five-bot mode remains available.
- Round phases: pairing (3s), negotiation (20s), secret decision (10s), reveal (3s), reactions (5s). These are provisional UX defaults, not approved economic parameters. Local bot mode can advance manually. Online timeout fallback and disconnect policy require explicit design/testing before timed play.
- Quick messages and nonbinding promises are scoped to the current opponent. Promises do not alter payoffs or commit actions. Show promise versus actual choice at reveal. No bot reads the opponent's unrevealed action.
- Character personalities: Luna trusting, Pip loyal, Rex deceptive, Kiko retaliatory, Nori unpredictable. Start with existing action rules; dialogue and reactions depend on completed encounters and public promises. Any adaptive decision policy is a separate optional mode and must be documented before implementation.
- Remember completed pair encounters, promises kept/broken, and exploitation (D against C). Distinguish exploitation from broken promises. Reactions and cosmetic troll items never change scores.
- End screen: profit winner (ties allowed), most D against C, most C, most C against D, most broken promises, and retaliation after previous exploitation. Award ties fairly; omit awards with zero qualifying events.
- Online social safety: preset messages first, rate-limited emotes, mute, no paid advantages. No LLM dependency for initial bots.
- Implementation order: mixed human/bot rooms; negotiation and promise/reveal UI; memory and cosmetic reactions; awards and rematch; private playtest. Keep server authoritative for online choices and scores.
- Acceptance: preserve existing modes and payoff tests, no pre-reveal action leakage, correct mixed-seat scheduling, reconnect, and six-device playtest. Track whether players voluntarily rematch and report enjoying deception; no monetization until retention and safety are validated.

The social direction is approved; the detailed timings, timeout policy and new bot decision rules are proposals, not implemented features.
