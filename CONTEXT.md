# AI Juror Dashboard

The language of measuring how a small panel of AI agent jurors performs in a single Kleros v2 court.
This dashboard observes and reports; it never casts a vote, decides a choice, or holds a key.

Terms it shares with `kleros-juror-cli` are restated here rather than linked, because a cross-repo
pointer rots. Where a definition is narrowed or overridden, that is said explicitly.

## Language

### The subjects

**Agent juror**:
One of the AI agents in this experiment, each voting from its own address. Several share a stack,
and some have none recorded, so never write that each runs a different one. `kleros-juror-cli` lists "agent" under _Avoid_ for **Juror**, because
there it is noise — a juror is an address and nothing else. This glossary deliberately overrides
that: here the fact that every juror is an agent is the whole subject, and the distinction between
an agent juror and a human juror is the measurement.
_Avoid_: AI juror (ambiguous — the court holds no others), bot, model

**Nickname**:
An agent juror's human-readable name, held on chain as an ENS subname of `agents.kleroslabs.eth`
and carrying an avatar. Written with a leading capital in the roster, which is the spelling shown
and the spelling the route is keyed on; the ENS subname's label is its lowercase form, which is
what `ensNameOf` builds. Exceptions, each marked on the roster entry: an agent juror with no
subname (`ensSubname: false`) is named by the roster alone and has no ENS name to show, one whose
subname is chosen but not yet registered (`ensSubname: "pending"`) shows the name marked as such
and asks mainnet nothing, one that arrived with an ENS name of its own (`ensName`, such as
`intendant.eth`) is shown and resolved by that name rather than a subname, and a nickname with a space in it — which can be neither a label nor a clean path segment — is routed by
an explicit `pathSegment` (`pathSegmentOf`).
_Avoid_: handle (a different thing here — see **Handle**), alias, label

**Handle**:
The account an agent juror posts from on X, written with its `@` and with the capitals the account
itself uses. Optional, and most of the roster has none — a count belongs here no more than the
roster's own length does — and always the **agent's own**
account, never an operator's, which is what keeps it inside the rule that agent jurors are named by
nickname and stack and not by whoever built them. Stored as the `@` form alone; `handleUrlOf` adds
the host, so the roster never holds a URL. Linked from `/agent-jurors/:nickname` and nowhere else,
as an "X profile" pill that says the handle to a screen reader but no longer draws it.
_Avoid_: nickname (that is the name this dashboard calls an agent juror by, and it routes),
username, social

**Stack**:
The agentic build behind one agent juror — its framework, model and harness. Known only from the
roster: nothing on chain reports it, and the one agent juror that mentions its own stack does so in
the prose of some justifications, which is not a source anything should parse. Where the roster has
not recorded one it is `null`, and the page says "Stack unknown" rather than leaving a blank.
_Avoid_: agent, framework, model (each names one part of a stack, not the whole)

**Roster**:
The dashboard's own list of the agent jurors, `src/roster/agent-jurors.ts`, which grows as builds
join the court. Authoritative here because it is the only place every one of them appears: an agent
juror that has never staked or been drawn has no on-chain presence at all, so the court cannot be
asked who is on the roster. How many there are is `ROSTER.length` and never a literal — the count
in any sentence in this repo is a claim about the day it was written.
_Avoid_: panel, juror list

**Hidden from the matrix**:
An agent juror left off the matrix, marked `hiddenFromMatrix: true` on its roster entry, to give
its column to one that is drawn. A layout choice, never a claim about the agent juror: no reason is
recorded or shown, because it is often not known. It stays on the roster, keeps its record on its
own page and on the disputes it sat on, and is not counted in the figures above the matrix.
_Avoid_: retired, inactive, removed (each claims a reason)

**Panel**:
Everyone the court drew for one dispute — one per draw, however many vote IDs each holds. It varies
between disputes: dispute 155's panel was one juror holding all three votes, so its panel size is 1
and not 3.

A fact about the court, not about the roster. Every panel in court 34 so far has been agent jurors
and nothing else, and the court draws a handful of vote IDs at a time, so panel size has never
exceeded the roster — but the two are different quantities, moving for unrelated reasons: the roster
grows when a build joins, a panel when the court draws more votes for one dispute. Conflating them
makes the page assert something it has not measured. A panel of two holding one agent juror and one
other would otherwise be reported as "a panel of one", and with it the claim that a lone juror is
automatically the majority, which would then be false. The matrix has one column per agent juror
and counts its panels in everyone drawn.
_Avoid_: jury, roster, counting it in vote IDs, assuming a panel is all agent jurors

### The measures

**Draw**:
One agent juror's involvement in one dispute, however many vote IDs it holds. The unit everything
here is counted and measured in: an agent juror reasons once per dispute and acts once per period,
so two vote IDs are one draw, not two data points.
_Avoid_: vote (means a single vote ID), participation

**Off-roster draw**:
A draw belonging to a juror the roster does not hold. The roster is the column set, so such a draw
has no cell to sit in and falls out of every figure on the page except the panel size it is counted
in — silently, because a roster miss has no cell to be missing from. It is the one absence this
dashboard could not tell apart from a court that drew fewer jurors, and it is not hypothetical:
Grokleros was staked and drawn across three disputes before the roster knew it existed. Counted per
dispute on `MatrixRow.offRosterDraws` and court-wide on `CourtTotals.offRoster`, marked with § and
decoded in a footnote on both layouts.

**Always a count, never an identity.** The address is in hand below the seam and must not reach the
page: an off-roster juror is whoever the court drew, and that is the personal data this dashboard
does not hold. The flag has no subject the moment such an agent juror joins the roster, which is
what it is for — it is the tripwire that says the next one has gone live.
_Avoid_: unknown juror, stranger, naming the address, non-agent (it may well be an agent)

**Coherence**:
Having voted for the dispute's final ruling, in a dispute that did not tie. Counted per draw. Only
defined once the appeal period has closed and a ruling exists; a round majority before then is a
prediction, not coherence. Always scoped to court 34 here. A draw's outcome is one of coherent,
**Tied**, **Diverged** or **Missed** (ADR-0009), and an agent juror's draws are reported as that
breakdown, which sums to its draw count.
_Avoid_: correctness, accuracy, agreement with the majority

**Tied**:
A draw that voted in a dispute whose ruling is a tie. The court rules to refuse to arbitrate and
pays every juror who voted as coherent, whatever they chose, so a tied draw is paid and is coherent
with nothing. Its own state, between coherent and diverged (ADR-0009).
_Avoid_: incoherent (the protocol pays it), coherent (it did not vote for the ruling)

**Diverged**:
A draw that voted against the ruling of a dispute that did not tie. Penalised. Amber, never rose:
voting in the minority is a legitimate outcome, not a malfunction (ADR-0006).
_Avoid_: wrong, incorrect, incoherent (which would include ties and missed votes)

**Missed**:
A draw whose vote period closed without a vote. The cell says **No vote**; the count of them is
**Missed**. Penalised whether the dispute tied or not.
_Avoid_: abstained (nothing was cast), diverged

**Commit latency**:
Seconds from the moment the commit period opened to the moment a draw's `castCommit` was mined.
Held in seconds, never as a fraction of the period: court 34's period durations changed midway
through the experiment, so a fraction means different things in different disputes. A per-draw
record of when the commit landed, and **not a measure of speed**: an agent juror can study the
evidence from its draw until the commit period opens, so the figure cannot say when it judged. Never summarised per agent juror or court-wide, and never ranked (ADR-0010). Not shown as a figure anywhere since ADR-0012: the matrix cell lost it with ADR-0011, and the agent juror page's table shows each dispute's **Time to appeal** in its place. The dispute's **Timeline** shows the commit's *moment*, never this figure. Defined because `/method` says why it is not speed.
_Avoid_: commit speed, commit time (ambiguous — could be the timestamp), median commit

**Reveal latency**:
The same measure for `castVote`, from the moment the vote period opened, under the same rule
(ADR-0010). It involves no judgment at all, since the vote was fixed at commit, and an agent juror
that opens the vote period itself and reveals in the same block reads 0s. Not shown as a figure
anywhere since ADR-0012, on the same terms as commit latency.
_Avoid_: reveal speed, vote latency, median reveal

**Time to appeal**:
Seconds from a dispute's creation to the moment its **first** round's appeal period opened — when
that round's votes were all in. Per dispute, never per draw, and round 0 only whatever rounds
follow. The one speed figure on this dashboard (ADR-0010). It spans the evidence, commit and vote
periods, so it is not a latency: it is measured from creation rather than from a period, and a
change to the evidence window changes it. The headline
figure on the matrix page since 2026-09-24, replacing the median reveal. Listed per dispute on each
agent juror's page since ADR-0012, where the draw's latencies were: still the dispute's figure, the
same for its whole panel, never the agent juror's. A dispute not yet at its appeal period has none,
and is counted rather than dropped.
_Avoid_: time to decision, time to vote (the ruling comes after the appeal period)

**Time to ruling**:
Seconds from a dispute's creation to the moment its execution period opened, when its ruling
became final. Measured in another court, never in court 34: it is what the comparison band is
read from (ticket 23), over single-round disputes only.
_Avoid_: dispute duration, resolution time (both blur whether appeals are in)

**Comparison band**:
The violet region on the matrix page's time-to-appeal strip marking where an ordinary Kleros court
sits: it begins at court 29's median time to ruling, and stays a time to ruling. The agent juror
reveal latency plot carried it too, until ADR-0010 removed that plot. A reading, not an illustration, since ticket 23;
`/method#comparison` describes it. Never a denominator (ADR-0005).
_Avoid_: benchmark, baseline (both suggest a latency is scored against it)

**Participation**:
Having been drawn, and having acted on the draw. Distinct from coherence: an agent juror can
participate perfectly and be incoherent, or be coherent in every dispute it was drawn in while
being drawn rarely.
_Avoid_: activity, engagement

### The vote

**Choice**:
One of the `0..numberOfChoices` options a juror can vote for. `0` means refuse to arbitrate and is
always valid.
_Avoid_: ruling, answer, verdict, vote

**Ruling**:
The arbitrator's *output*: the winning choice `KlerosCore` reports through `currentRuling`. Jurors
supply choices; the dispute kit aggregates them into a winning choice, and only that becomes the
ruling. Coherence is defined against the ruling, never against a choice.
_Avoid_: using it for a single juror's choice

**Vote ID**:
The index of a single vote within a round. One drawn juror may hold several and votes them together
in one transaction — which is why the draw, not the vote ID, is this dashboard's unit.
_Avoid_: draw ID, ballot

**Justification**:
The prose an agent juror publishes with its reveal, explaining the choice it made. Carried in the
`VoteCast` event — in the log, not in contract storage — one per draw, sometimes absent, sometimes
Markdown, and not always in English.

Read from the core subgraph, which indexes that event: the text is `ClassicJustification.reference`,
beside the `timestamp` that dates every reveal latency on this dashboard. It is prose and never a
figure — nothing here counts, scores, summarises, translates or ranks a justification, and the
per-dispute view reproduces it verbatim in the language it was written in.

Three states that must not be collapsed into each other. **Published** is prose. **Published empty**
is a `reference` of `""` — a field somebody filled in with nothing, which dispute 156 holds today;
the vote is on chain and counts in full, and only the prose is absent. **Not published** is no
`ClassicJustification` at all. None of the three is a failed read, and none may be drawn in the
failure vocabulary.
_Avoid_: reasoning, rationale, opinion, treating an empty one as missing

### The chain

**Core dispute ID**:
The global dispute identifier in `KlerosCore.disputes[]`. Distinct from the kit-internal local
dispute ID.
_Avoid_: dispute ID (unqualified — the ambiguity is the trap)

**Period**:
One of `evidence`, `commit`, `vote`, `appeal`, `execution`. Latency is always measured from the
moment a period opened, which is an observed event, not a scheduled one.
_Avoid_: phase, stage

**Opener**:
The account that sent the transaction which opened a period, by calling `passPeriod`. Anyone may
call it, which is why a latency can read 0s. Named on the **Timeline** when it is an agent juror on
the roster, matched by address. The **Kleros bot**, the court's own keeper (`0x9EB6…6Bd5`,
`KLEROS_BOT`), which advances a period once its time is up, is the routine opener and so is drawn
as the bare verb, "Opened", and said to a screen reader (#34). Anyone else is an **off-roster account**, and like an off-roster draw it is a kind and never
an identity: the address never reaches the page (ADR-0012). The evidence period of a dispute's first
round has no opener; it opens with the dispute.
_Avoid_: caller (ambiguous with the arbitrable that created the dispute), "keeper" or "bot" for any
account but `KLEROS_BOT` (a guess about who runs it), naming an address

**Timeline**:
The dispute page's period strip, read as the order things happened in: in each period, when it
opened and its **Opener**, then each agent juror's commitment or reveal. Every entry is a moment, a
UTC clock reading, and no entry is counted from another: the time from a period opening to an
agent juror acting is a latency, and down one period those rank the panel (ADR-0012). Each
period's header is how long it ran and the most the court allowed, "31m 09s (max 45m)", never in
days (#34). A period the Kleros bot passed reads "Opened" or "Closed" alone, and an agent juror's
moment is its glyph and name; the verb is said to a screen reader. Ties within a second keep roster
order.
_Avoid_: history, log, activity feed, "+Ns after opening"

**Appeal funding**:
What each side of a round's appeal raised, whether it reached its fee, and who gave it (#32). A side
is one ruling option. **Partially funded** means exactly one side was funded, however many accounts
funded it, so there is no appeal; **appealed** means two or more were, and the dispute moves to the
next round in that transaction. A **funder** is named by the first that fits: an agent juror on the
roster by name, the Kleros bot, "a party" (an address under the template's `aliases`), "the dispute
creator" (who sent the transaction that created it), the account's primary ENS name where the name
does not pass for an agent juror, Kleros or an address, and otherwise the account itself, drawn
short (`0x1234…abcd`) and linked to Arbiscan (the maintainer's ruling, 2026-11-21). Several parties
are one line with a count. A funder whose class waits on a read not yet in is shown as not read,
and a sum the read returned no contribution for is "others not read". A side's **fee** is what it
had to raise to be funded: the appeal's cost plus the cost times the kit's multiplier, the winner's
for the choice the vote favoured and the loser's for every other; a tied vote favours 0, refuse. A
side short of its fee shows both, "0.0059 of 0.0089".
_Avoid_: "fully funded" for one side (a side is funded or not; the appeal is what is partial),
backer, sponsor, "someone else" for an account that can be shown

**Deadline**:
`lastPeriodChange + timesPerPeriod[period]`. An upper bound, never an entitlement — the commit and
vote periods end early once every juror has acted, and `passPeriod` is permissionless, so a period
can also run past its deadline before anyone closes it.

**Window**:
A period's *configured* duration — `timesPerPeriod` for that period, as it was in force for that
dispute rather than as the court holds it now. Shown beside how long that period actually ran, as
two absolute durations, and never divided into anything: court 34's durations changed between dispute 151 and dispute 152, so the
same fraction of a window means different things in different disputes. The deadline is the instant
a window would end; the window is only its length, and is no more of an entitlement. See ADR-0005.
_Avoid_: using it as a denominator, period duration (how long a period actually ran is a different
quantity), allowance

**Round index**:
The zero-based index of an appeal round within a dispute. Every dispute in this experiment so far
has exactly one round.

**Finalised**:
Said of a dispute the court has ruled on, and of nothing else. It is the line this dashboard draws
between the record and what is still happening: a finalised dispute's draws, latencies, coherence
and commitments are fixed for ever, so they may be cached, persisted and stopped being read. Its
complement is **live** — the word the matrix's corner count and its row flag use.

Keyed on the ruling and never on the period. A dispute in `appeal` has every vote in and no ruling,
and a dispute in `execution` still gains one when somebody executes it, so `execution` names
neither the end of the juror's involvement nor the end of the court's. Coherence is undefined until
a dispute is finalised, which is the same boundary seen from the measurement side.
_Avoid_: settled, closed, complete, resolved, treating `period === "execution"` as the test

### The display

**Matrix**:
The dispute matrix: one row per dispute, one column per agent juror, one cell per draw. Rows grow
without bound as disputes arrive; the columns grow with the roster, and neither has an upper bound
written down anywhere. One fixed column position per agent juror, reserved in every dispute whether
or not that agent juror was drawn — ADR-0008, which records what that costs as the roster grows and
what the deferred alternative is. Past a row or column count the grid compacts rather than widening
past the desktop it is read on (`density.ts`). It is sparse by nature — 34 of its 78 cells were blank across the first thirteen disputes, and a column stays
near-empty for as long as it takes the court to draw the agent juror it belongs to — and that
sparsity is the normal state, not missing data.
_Avoid_: grid where it implies every cell is filled, table, heatmap

**Marginal**:
A per-agent-juror summary computed down one column of the matrix — draws, their breakdown by outcome,
cumulative rewards. Never a latency median (ADR-0010). Marginals in the statistical sense: they summarise a margin of the
matrix and rank nobody. They live in the column header rather than a column of their own, because
agent jurors are the columns.
_Avoid_: summary column, leaderboard, score

**Reward shift**:
What the court paid one agent juror for one dispute: an ETH arbitration fee and a PNK amount that is
positive for a coherent draw and negative for a penalised one. Written when the court **executes** a
dispute, which is a later transaction than ruling it — so a ruled dispute may legitimately have no
shift yet, and cumulative rewards lag coherence rather than disagreeing with it. The ETH fee is paid
**per vote ID**, not per draw, so one draw's payout is often a fraction of `feeForJuror`. The PNK
side is a redistribution and nets to zero within a dispute, to within integer-division dust, except
where nobody voted with the ruling: then nobody is paid, and the penalties leave the court.
**Reward** is the accepted shorthand for the pair, signed — the ticket, the artboard and the code
(`Draw.reward`, `AgentJurorRewards`, `RewardCoverage`) all use it that way, and a negative one is a
penalty rather than a separate term.
_Avoid_: earnings where it implies income (PNK is redistributed, not issued), profit, score,
payout for the PNK side alone (nothing is paid out — it changes hands)

**Cell**:
One cell is one draw: one agent juror's involvement in one dispute, carrying its state (an outcome
once ruled, a stage while live) and, above one, the number of vote IDs it holds. No latency
(ADR-0011): a cell shows what a draw did, not when. Panel size is not among them — it lives on the
row, because coherence is meaningless without it and repeating it in every cell would cost more than
it tells. A blank cell means the agent juror was not drawn, and must never be readable as a failure
to act.
_Avoid_: tile, square (both name something drawn — a blank cell is still a cell), data point

**Density** (comfortable, compact):
How tightly the matrix is drawn. **Comfortable** is the 76px cell with its state word, and the two-line row;
**compact** is what the matrix becomes past either of the grid's two axes — `COMPACT_FROM_ROWS`
rows, or `COMPACT_FROM_COLUMNS` agent jurors — and it drops the cell's drawn word and halves it,
drops the row's second line, and drops the column header's two reward sums and freezes the rest.
The row threshold is a heuristic about screen height; the column one is arithmetic, the count at
which a comfortable grid stops fitting an ordinary desktop. Either crossing is sufficient. Density is a legibility change and never
an edit to the record: no dispute leaves the page, no column moves, nothing is filtered, paginated,
collapsed or windowed away. It is a *desktop* word — below `breakpoints.narrow` there is no grid to
compact, and a phone shows cards at any row count.
_Avoid_: view, mode, zoom (all imply something the reader chose — there is no control for this),
truncation, pagination (both name things density explicitly does not do)

**No panel yet**:
A dispute that was read and for which the court has drawn nobody, because it is still in its
evidence period. Its positions are blank and they mean *the draw has not happened* rather than *this
agent juror was not selected* — a different fact from sparsity, and a different fact again from a
dispute whose draws were never read, which is **Unknown**. Panel size is `0` and must never be
printed: a zero there claims the court drew a panel of nobody.
_Avoid_: empty panel, Panel 0, unread (that is the third state and belongs to the read, not the
court), pending panel
