# Measurement rules: what counts, and what must never be computed

The unit of measurement, the dispute states that break an aggregate, and the one ratio this
dashboard never shows. Every rule here exists because a plausible-looking aggregate was wrong.

Each entry below cost real effort to discover and is easy to get wrong again.
They are facts about this codebase and the live court, verified against chain, subgraph
or a browser at the time noted. `CLAUDE.md` § Tripwires carries a one-line form of each;
this file is the full account.

- **A ruled dispute can legitimately have no payout.** Shifts are written by `execute()`, a later
  and separate transaction from ruling, so cumulative rewards lag coherence by hours. This is why
  ticket 10 has **no** coverage cross-check in the shape of the commit scan's `CommitCoverage`
  (retired with ADR-0012): "every draw in a ruled
  dispute has a shift" is true of the captured court and would cry "short read" over an ordinary
  state lasting hours — the false caveat this file warns about four times over. The disclosure is
  the affirmative one instead: `RewardCoverage.paidDraws` says what the figures are summed *over*.
- **The unit is the draw, not the vote.** Across the first thirteen disputes, 61 votes collapsed to
  44 draws. The subgraph's `totalCoherentVotes` / `coherenceScore` are per-vote *and* global across
  all courts — unusable here (ADR-0002). `ClassicJustification` is conveniently one per draw.
- **A dispute arrives in `evidence` with no panel and an all-zero timeline.** Disputes 167, 168 and
  169 landed that way on 2026-08-25. Nobody has been drawn yet, so the row is blank end to end and a
  panel size of zero, and `commitOpenedAt` parses to null — the same null the execution slot carries
  for a dispute in `appeal`. Two things this breaks, both found by running against the live court
  rather than a fixture. The matrix's own "On the empty cells" note says every blank is random draw
  sparsity, which is true of a dispute that has a panel and false of one that does not — the draw
  has not happened rather than not selected anyone. And `court-subgraph.integration.test.ts`
  asserted `commitOpenedAt > 0` for every dispute the court returns, which was true until it wasn't;
  it now asserts null for `evidence` and a moment for everything else. Any assertion quantified over
  "every dispute the court holds" has this shape and will expire the same way. Ticket 13 fixed the
  neighbouring case — a dispute whose draws were never *read* is drawn as Unknown and counted out
  of the sparsity figures — and **ticket 17 closed this one**: there are now three absences and
  each has its own words. A dispute that was read and has no panel yet says "No panel yet" on the
  row and on the card (`panel.ts`, quiet, neither rose nor Unknown), its blanks are counted apart
  on `Sparsity.undrawnDisputes` and `undrawnPositions`, and the sparsity note names them by id
  before claiming that a blank means an agent juror was not selected. `Panel 0` is gone from both
  layouts: a zero there claims the court drew a panel of nobody.
- **Dispute 155 had a panel of one.** Coherence is tautological there. Any aggregate carries this.
- **A tie pays every voter as coherent** (2026-11-02, ADR-0009). A level vote rules 0, and
  `DisputeKitClassicBase._getDegreeOfCoherence` then scores `voted && (choice == winningChoice ||
  tied)`, so nobody who voted is penalised. Comparing votes against the 0 called whole panels
  diverged — dispute 249's three voters earned PNK while the matrix said Diverged. Read
  `Dispute.tied`, and only once `ruled`: before execution the subgraph's flag and `currentRuling`
  follow the running tally. The subgraph's own `coherenceScore` gets ties wrong too (it counts only
  0-voters). 6 of the first 166 court 34 disputes tied.
- **A dispute in `appeal` has every vote in and no ruling.** Disputes 164–166 sat there with all
  twelve draws revealed and `ruled: false`. That is a real state and not a transient one — the
  appeal period runs ~18h — and it is none of the three the cell design first named: not coherent
  or diverged (no ruling to compare against), not a missed vote (it voted), not awaiting or
  committed (it revealed). The matrix words it `REVEALED`, a third stage of the live family. Any
  aggregate must exclude these draws from coherence, or it will invent a coherence figure out of a
  prediction. The cell marks it `●●`, two filled step pips, in violet (`●` in mint until #50).
- **The matrix is sparse** — it was 44% empty over the first thirteen disputes, and the newest
  column is emptier than that: an agent juror joins the roster before the court has drawn it, so
  `grokleros` held 3 of 46 rows on 2026-09-04. A design that assumes a full grid will look broken.
- **Latency is never shown as a fraction of a window** — not in a cell, not in an aggregate, not on a
  detail view. The court's durations changed mid-experiment, so the same ratio means different things
  either side of dispute 152, and a percentage is false the moment it is quoted away from the page.
  ADR-0005. Where the window matters it appears *beside* how long the period actually ran, as two absolute
  durations.
- **Per-draw latency is not speed, and nothing summarises it** (2026-11-20, ADR-0010, issue #8).
  Commit latency cannot see deliberation: the evidence is public from creation and the panel is
  drawn in the evidence period, so an agent juror can reason before the commit period opens.
  Reveal latency involves no judgment, the vote being fixed at commit. And both start on whoever
  called `passPeriod`: Intendant (`0xC05e…f539`) calls it itself and reveals in the next
  transaction of the same block, so it reads 0s, which is a true reading of a definition that
  measures reaction to an opening. Re-timing only the self-openers (#5, #6, #7, closed unmerged)
  would have put two clocks in one column. So there is no median, plot or ranking of either, per
  agent juror or court-wide; each draw keeps its own figures, and **time to appeal** is the one
  speed figure. Stage 2 of #8 (ADR-0011) took the figures out of the matrix cells, the phone
  slots and the dispute panel, leaving them on the agent juror page's table of draws. Stage 3
  (ADR-0012, #13) took them off that table too, putting each dispute's time to appeal in their
  place (the dispute's figure, the same for its whole panel), and put the *moments* back on the
  dispute page as a timeline of UTC clock readings, none counted from an opening, beside who
  opened each period — named only when an agent juror on the roster did. No page shows either
  latency as a figure now. The `CommitCast` scan survived for the timeline alone: one dispute's,
  never the court's.
- **A draw belonging to a juror the roster does not hold is counted, and was silently dropped
  before ticket 25.** `draws-subgraph.ts` scopes its query by court and not by juror, so every draw
  in court 34 is in hand — but the roster is the column set, so an address outside it has no cell
  to sit in, and `groupDraws` skips it after counting it in the panel. The result was an absence
  with no shape: the row reported fewer draws than the court made, nothing threw, nothing was
  blank, and no coverage counter could see it. `grokleros` was in that state across three disputes
  and a person noticing was the whole of the detection. `MatrixRow.offRosterDraws` is the count per
  dispute and `CourtTotals.offRoster` the court-wide pair; the § flag and its footnote say it on
  both layouts. **The flag has no subject today** — ticket 24 added the agent juror that was its
  only example — which is the point of it: it is the tripwire for the next one going live.
  A count and never an address, `CLAUDE.md`'s no-personal-data invariant at the one field able to
  breach it.
- **The comparison band is court 29's median time to ruling, over single-round disputes only**
  (ticket 23). It was a five-day constant until then, the only figure on the page that did not
  come from a read. Four choices shape it, and each was made against something that would
  flatter the experiment. **Single-round only**, because court 34's are single-round and an
  appealed dispute takes far longer. **One named court, not a pool**, because the courts are
  configured differently and a pooled median describes no court a reader can check. **Court 29**,
  because on 2026-09-23 it had 87 disputes against 33 for the next court. Its median was 3d 23h,
  against about 4.0d for court 32 and 6.2d for court 31, so it was not chosen for being slow.
  **No band at a default**: in flight, failed, short, or nothing to measure, the plot draws no
  band and says which. A short read is compared against the court's own `numberDisputes` and
  reported as the two counts, because a median over part of a court is not that court's.
- **The headline is time to appeal, not median reveal** (maintainer's ruling, 2026-09-24). Seconds
  from a dispute's creation to its **round 0** `appealOpenedAt`, one value per dispute, over the
  disputes that have reached it; the rest are `TimeToAppeal.notYetAtAppeal` and counted on the
  strip. It spans the evidence period, so the 2026-08-26 evidence-only change, which moved no
  latency, does qualify it: disputes created before 26 August ran a longer evidence period inside
  it. Nothing on the tile marks them (there is no †, and `markedAppealWindows` never shipped);
  `/method#window` says it in prose. The strip's violet band is still court 29's **time to ruling**,
  a longer quantity; it was deliberately not re-read as a time to appeal, and `/method#comparison`
  says the two differ.
