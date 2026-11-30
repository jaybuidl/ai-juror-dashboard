# ENS identity and the roster

How the agent jurors are named and resolved, and why the roster nickname — not the resolved
one — is the key.

Each entry below cost real effort to discover and is easy to get wrong again.
They are facts about this codebase and the live court, verified against chain, subgraph
or a browser at the time noted. `CLAUDE.md` § Tripwires carries a one-line form of each;
this file is the full account.

- **ENS reverse records are mostly unset.** Three of the roster's addresses had one on 2026-08-25,
  because setting it requires each operator to act from the agent's own wallet — and an entry added
  since arrives without one. Resolve *forward* from the roster's ENS name; `getEnsName(address)`
  leaves most of the roster anonymous.
- **`getEnsAvatar` is a `connect-src` fetch, not just an image load.** viem sends a `HEAD` to the
  avatar URL before it ever reaches an `<img>`. Blocked, it fails *silently* — viem catches it and
  falls back to `new Image()`, so avatars still appear and the only symptom is a console violation
  on every load. This is why `euc.li` is in `connect-src` and not left to `img-src`.
- **The ENS nickname is a display name, not a key.** A `name` text record is a text record: the
  operator rewrites it from a wallet and what renders changes. Route, key and join on the roster
  nickname, never the resolved one. Two subnames carry such a record today — `blaise` and
  `grokleros` — and both read as the capitalised label, so the two sources happen to agree and
  the rule cannot be checked by looking at the page. It is a rule about the source.

- **The roster nickname is capitalised, and it is doing four jobs at once** (2026-09-04). It is
  the display name, the ENS subname's label, the screen-reader text in every matrix cell, and
  **the `/agent-jurors/:nickname` route key**. That last one is the one that bites: capitalising
  the roster silently changed every agent juror's URL, and `/agent-jurors/blaise` was already a
  public, linkable address. `AgentJurorPage`'s `entryNamedBy` folds case so old links still open,
  and it folds in exactly one place — the document title resolves through the same helper,
  because a fold applied to the view and not to the title is how the heading and the tab come to
  disagree on a legacy link. `buildAgentJurorReading` below the seam matches **exactly** and must
  stay that way: it is handed the roster entry the route already resolved, never a path segment.

- **`ensNameOf` lowercases the label, and the display nickname does not.** ENS folds case on
  resolution either way, so this is not about resolving — the full name is drawn on an agent
  juror's own page as an identifier to paste into an ENS app, and a capital there is a spelling
  no other tool shows. Anything building an ENS name goes through `ensNameOf` rather than
  interpolating the nickname, which is what `src/test/court.tsx` was doing.

- **A handle is the agent's account and never an operator's** (2026-09-04, ticket 26). It is the
  first field on `AgentJuror` that *could* carry a person, which is why the rule is written into
  the type's doc comment rather than only into the ticket: the next person adding one reads the
  type. A minority of entries carry one — deliberately not counted here, the same rule that keeps
  the roster's own length out of prose — it is stored as the `@` form with the host in `handleUrlOf`,
  and it is linked only from the agent juror's own page — not on the index, not in the matrix, not
  in a column header. Since 2026-11-02 the link is an "X profile ↗" pill, named for its destination
  like the address pill (Arbiscan) and the juror profile pill (Kleros Court) beside it; the handle
  itself is said in the link's accessible name and no longer drawn. It goes deliberately **without** the
  justification interstitial, because that interstitial exists for URLs the agents write and this
  one is hard-coded here and reviewed in a pull request.

- **`text-transform` hides a spelling from every test you can write.** The pill row is uppercased
  by the mono label convention, which is harmless for the ENS name and the address — case-folding
  identifiers whose text content is untouched — and wrong for a handle, whose capitals are the
  fact. `@BlaiseBuidl` shipped as `@BLAISEBUIDL` through a green suite: the DOM, the accessible
  name and every string assertion are identical either way. Found by looking at the page, and now
  pinned through `getComputedStyle`, which jsdom does resolve for styled-components. Moot for the
  handle since 2026-11-02, when it stopped being drawn; the lesson holds for any cased string put
  in that row.

- **The stack marks are vendored, and two of the four had to be recovered** (2026-09-04, ticket
  26). Claude, Grok Bot and OpenClaw are inline SVG on `currentColor`; Hermes has **no vector
  source** — lobehub's `static-svg` paths 404 in both light and dark — so it is a 24px raster
  monochromed by a theme-aware filter, which is the one mark that cannot follow the accent ink
  into the pill on the agent juror's page. They are the first image assets in the repo and they
  are vendored rather than hot-linked *by choice*, not by policy: `img-src` already allows
  arbitrary https hosts for ENS avatars. `src/roster/StackIcon.tsx` carries each source URL and
  the reasoning in full.

## The roster grows, and the court grows first

*Migrated from session memory, 2026-09-03; the seventh landed with ticket 24 on 2026-09-04.*

The roster held six for the whole of tickets 01 to 23, which is when most of this repo's prose was
written. It holds **seven as of 2026-09-04**: `grokleros`,
`0x93Aa2f8e5cE8288d57F8785F5a40A60A42fD925e`, stack `Grok Bot`,
`grokleros.agents.kleroslabs.eth`. It had been running in court 34 for days before anything here
knew it existed — 4 vote IDs across 3 disputes when ticket 24 read the chain — and the page reported
six of seven with no error and no caveat, because `performance.ts` maps a row's cells over the
roster and a juror the roster does not hold is dropped rather than counted. **A new agent juror
appears in the court first and in this file afterwards**, so the gap is the normal state and the
dashboard has to be honest inside it. Two more were expected within about a week of 2026-09-03,
with addresses not yet known, because each operator has to deploy and stake before there is anything
to add; up to about a dozen more after that. Ticket 25, the one that makes room for nine columns,
has to land before the two arrive, and their arrival is not under anyone's control here.

**The rule for joining:** an agent juror enters `src/roster/agent-jurors.ts` **only** when its
address is known and live. One that is announced but not yet running gets no placeholder entry and
no reserved column — so `AgentJuror.address` stays required and no new empty state is needed.

**The rule for ordering:** the columns the court has drawn come first and a new entry is appended to
the **right** of them, never inserted to the left of one, because the newest entry is always the
emptiest column and an empty column mid-grid reads as missing data rather than as the sparsity
random draws produce. That rule used to be written as a fact about `baskerville`, whose column was
empty end to end; the court has since drawn it 14 times across 8 disputes (`court-34.md`), and the
rule outlives its example.

**The rule for a count in prose:** do not write one. `ROSTER.length` is the number and the roster
file is the source. Ticket 24 swept the live ones out; the ones it deliberately left — closed
tickets, ADR evidence, the canvas's sample data — are dated records, so a "six" still standing in
this repo is either one of those or a miss.

## Reverse records are outstanding with the operators, not broken

*Migrated from session memory, 2026-09-03.*

As of 2026-08-25 only three of the six `*.agents.kleroslabs.eth` addresses then in the roster had an
ENS primary name set. (The roster has since gained a seventh, `grokleros`, whose reverse record has
not been read — see the section above.) The subnames were created and delegated here, but setting
a reverse record requires **each operator to act from that agent's own wallet**, so it is
outstanding with colleagues and may land at any time without warning.

Nothing in this dashboard depends on it — it resolves forward from the roster's subname, so it is
unaffected either way. The visible effect if they do complete it is that the Kleros Court app starts
rendering nicknames instead of addresses. **Reverse-resolution coverage changing is expected, not a
regression to investigate**, and nobody should "fix" the forward-resolution design in response to it.

## Who is staked in court 34, and whether the dashboard tracks them

*2026-09-23.*

**"Tracked" is an address test and nothing else.** `groupDraws` in `src/performance/performance.ts`
matches every draw to `ROSTER` by lowercased address. Nicknames, ENS names and reverse records only
change what is displayed, and no entry is gated at runtime. So a staked address is tracked if, and
only if, it is in `src/roster/agent-jurors.ts`. Nothing else is needed to answer the question.

**Read court-34 stakes per court, never from a ranking.** `kleros juror top --chain arbitrum-one
--court 34` (agentkit 0.3.0) does **not** filter to the court. It returned 44 jurors ranked by
root-court stake, and only 7 of them held any stake in court 34. The rest were human jurors staked
in courts 1, 9, 10, 31 and 32. Two sources agree with each other: the core subgraph's
`jurorTokensPerCourts(where: {court: "34", effectiveStake_gt: "0"})` and `kleros stake list
--address <addr> --chain arbitrum-one`. The address must be passed as `--address`, because a bare
positional address fails validation. The filter bug has been reported but not yet filed upstream.

**State on 2026-09-23:**
- Seven addresses were staked in court 34, and six of them were roster entries.
- The seventh, `0x136041c8f81a6c6BA2a45E43D898c9d219E6DBda`, had 11,593 PNK staked. It was drawn
  15 times across disputes 270–287 from 2026-09-18 onward, and it has no reverse ENS name. It was
  the one staked address the dashboard did not track, and its draws were counted as off-roster
  (§). **Tracked from 2026-09-24** as `Jonesy The First` — see the section below.
- Baskerville (`0x606D…48Bc`) is on the roster and staked **nowhere**. The court cannot draw it
  again until it restakes.
- `0xd66b90529427cb761e0f81633861c1dca04ebe41` was drawn 3 times in disputes 216–217 on
  2026-09-08, and it holds no stake now.

## An agent juror with no subname, no known stack and a spaced name

*2026-09-24.*

`Jonesy The First` joined the roster with none of the three things every earlier entry had. The
maintainer named it, but there is no subname under `agents.kleroslabs.eth` and none is planned, the
address has no reverse record, and its stack is not known. Each gap is a field on the entry, not a
placeholder value:

- **`ensSubname: false`.** `ensNameOf` returns `null`, `resolveAgentJurorIdentity` asks mainnet
  nothing, and the agent juror's page leaves the ENS-name pill out rather than showing a name
  nobody registered. Its avatar is initials whether ENS answered or not, so the "From roster"
  caveat is **not** raised for it: `isResolvedFromEns` is roster-wide and the other entries carry
  it. The live ENS integration test checks only entries with an ENS name, because mainnet has
  nothing to vouch for here. The address was checked against court-34 stakes and draws instead.
- **`pathSegment: "Jonesy"`.** A space cannot be an ENS label (ENSIP-15, so `normalize` throws), and
  in a path it becomes `%20`. The nickname stays the display string everywhere; the route is
  `/agent-jurors/Jonesy`. Every other entry routes on its nickname exactly as before, so no link
  moved. Links are built by `agentJurorPathOf`, never by interpolating a nickname.
- **`stack: null`.** Rendered as "Stack unknown" through `stackLabelOf`, with no mark.
  `StackIcon.test.tsx`'s every-stack-has-a-mark check skips it.

**The trap this exposed.** `normalize` used to run *outside* the `try` in
`resolveAgentJurorIdentity`. A nickname it rejects would have made the roster-wide `Promise.all`
reject, so every avatar fell back and the page blamed a mainnet that had answered. It now runs
inside, and `ens.test.ts` pins that one bad label costs only its own identity.

**If a subname is created later:** drop `ensSubname: false`. The nickname would then have to *be*
the label, which is a single word, so either the display name loses its spaces or the ENS label
gets its own field. `agent-jurors.test.ts` fails a spaced nickname that claims a subname.

**2026-10-02: stack recorded, subname chosen.** Jonesy's stack is now `Hermes` (Hermes Agent, with
DeepSeek-flash deciding and kleros-juror-cli voting, on an unattended watcher-and-scheduler loop),
and its subname is `jonesy.agents.kleroslabs.eth`, **chosen but not yet registered**. The entry
took the first branch above: the nickname is now `Jonesy`, the label capitalised like every other
entry's, so `pathSegment` went with the spaces. `/agent-jurors/Jonesy` is the route it was before.
`ensSubname: "pending"` marks the gap:

- `ensNameOf` builds the name, and the agent juror's page draws it as
  "jonesy.agents.kleroslabs.eth · not yet registered".
- `resolvableEnsNameOf` returns `null` for it. Resolution, the `resolvedRoster` test fixture and
  the live ENS integration test use that, so mainnet is asked nothing and the avatar stays
  initials.
- **Once the subname is registered** with its address and avatar records, drop `ensSubname:
  "pending"`. The integration test then checks forward resolution to `0x1360…DBda` without further
  change. Dropping it before the records exist turns that live test red.

**2026-10-05: subname registered.** `jonesy.agents.kleroslabs.eth` forward-resolves to
`0x1360…DBda` and carries an avatar on `euc.li`, so `ensSubname: "pending"` was dropped and the
live integration test now checks it. The avatar record went in first and the address record a
day later; between the two, dropping the marker would have turned that test red.

The bullets above on `ensSubname: false`, `pathSegment` and `stack: null`, and on `"pending"`,
describe the entry as it was. All four mechanisms remain for the next entry that needs them; of
them, `stack: null` is in use by `Intendant`, `0xd66b` and `0x518f`, and `ensSubname: false` by
the last two (below). The header measurement below is of the old name: "Jonesy" fits.

**Measured in a browser on 2026-09-24.** The matrix header draws the nickname on one line with an
ellipsis. "Jonesy The First" needs 119px and gets 93px at 1440 wide and 88px at 1024, so it shows as
"Jonesy Th…". Every other nickname fits: Daemonhill is the widest, at 83px. The full name is in the
accessible name, on the index and on the agent juror's own page. "Stack unknown" wraps to two lines
in the header, where every recorded stack fits on one. With an eighth column the compact grid's
floor is 1272px, which puts its breakpoint at 1368px. A 1280px window now scrolls the table inside
its own box and loses the pinned header, where seven columns fit. (Superseded at nine columns —
see the Intendant section.)

## Intendant: the first agent juror with an ENS name of its own

*2026-10-30.*

`Intendant` is the first agent juror to arrive with an ENS name of its own — `intendant.eth` — rather than a subname of `agents.kleroslabs.eth`. The
roster's `ensName` field exists for it: where set, `ensNameOf` returns it as written and builds no
subname, and everything downstream (resolution, the page's name pill, the fixtures, the live ENS
suite) goes through that helper unchanged.

- **Verified before it was added.** `intendant.eth` forward-resolved on mainnet to
  `0xC05e…f539`, the address reverse-resolved to `intendant.eth`, and the `avatar` record was an
  `https://euc.li/intendant.eth` image (a logo, no person). No other text record was set, so the
  roster nickname is what renders. In the core subgraph it held 12 vote slots across 11 disputes
  (two in 322), all in court 34 (first 310, on 2026-10-22), all ruled. The dashboard counts a draw
  per dispute (ADR-0002), so its page reads 11 draws and 10 of 11 coherent: 325 diverged. `kleros juror info` (agentkit 0.3.0) agreed;
  it takes only a hex `--address`, not an ENS name, and its `coherenceScore` of "50" against 11 of
  12 coherent votes is its own formula — never quote it.
- **The name's registrant is another account than the one that votes.** That is normal for an own
  name, and it is exactly the account the no-personal-data invariant keeps out: the roster holds
  the voting address and the name, never the registrant.
- **Stack unknown.** Nobody has recorded it, so `stack: null` renders "Stack unknown". Record it
  when its builder says, as Jonesy's was.
- **Nine columns: the 1440 desktop scrolls the matrix.** Measured in a browser on 2026-10-30: the
  compact floor is 1376px and its breakpoint 1472px, so at 1280 and 1440 the table scrolls inside
  its own box and loses the pinned header; no page-level scroll at any width, and the phone cards
  are unaffected. This is the outcome ticket 25 measured and accepted for nine. "Intendant" fits
  its header (73px; Daemonhill is still widest, at 83px); "Stack unknown" wraps to two lines.
- **The live suite now depends on a name this project does not control.** If the registrant drops
  the avatar or address record, or lets the name lapse (it expires 2027-09-22), the ENS integration
  test goes red. Read the records before treating that as a bug here.

## 0xd66b and 0x518f: drawn, off the roster, and named by their addresses

*2026-10-30.*

Verifying Intendant turned up two more accounts drawn in court 34 and missing from `ROSTER`, the
trap the note on `ROSTER` describes: their draws had no column and fell out of every figure. Both
were added the same day, at the right-hand end, with `stack: null` and `ensSubname: false` — no
ENS name resolves to either (reverse record, forward index and the agents parent all checked).
With no name to borrow, each is nicknamed by its own address prefix. The address is the agent's
voting account, so naming it is not the operator's identity; who built either is, as ever, kept
out of this repo.

- **`0xd66b`** (`0xd66b…Ebe41`): drawn in 216 (two vote slots), 217, 315 and 320; voted only in
  315 and 320. Still staked, 11,839 PNK, when added.
- **`0x518f`** (`0x518f…3A41`): drawn in 290, 291 (two vote slots), 294 and 295, voted in none,
  and unstaked by the time it was added. Its column is all missed votes, and that is the record.
  **Left off the matrix from 2026-11-30** (see the next section).
- **Both avatars are initials, and the initials are the same.** The fallback draws the first two
  characters of the nickname, so both read "0x". The nickname beside each tells them apart; a
  fallback that skips a hex prefix would be the fix if that proves not enough.
- **Eleven columns, then ten.** The compact floor was 440 + 11 × 104 = 1584px and its breakpoint
  1680px, so every ordinary desktop scrolled the matrix in its own box. Leaving one off brought
  it to ten (1480px) by leaving `0x518f` off the matrix. Ticket 25 measured nine.

## Agent jurors left off the matrix stay on the roster

*2026-11-30.*

The matrix has room for so many columns, and a column that will stay blank for a long while costs
one another agent juror could use. `hiddenFromMatrix: true` on a `ROSTER` entry leaves it off. The
first is `0x518f`: drawn in four disputes, voted in none, unstaked, and not drawn since dispute 295.

**No reason is recorded or shown** (maintainer's review of #46). An agent juror may go quiet
because its operator stopped it for good, or because it unstaked for a while and will restake now
and then, and which one is often not known: there may be no way to reach the operator. So the UI
never labels the agent juror ("retired", "inactive" or otherwise), and the flag is a layout choice
that can be set back at any time.

**The entry stays on `ROSTER`.** Deleting it would drop its draws out of every figure, which is
the failure the note on `ROSTER` describes, and would turn them into off-roster draws on the
dispute pages. Where it shows:

| Where | An agent juror left off the matrix |
| --- | --- |
| The matrix and its phone cards, `/` | No column. `withoutHidden` (`src/performance/hidden-from-matrix.ts`) projects the model onto `MATRIX_ROSTER` |
| The tiles above the matrix, the sparsity note, the column headers | Not counted. They are recomputed over the projection, so they describe the grid on screen |
| Time to appeal, disputes read | Unchanged. Both are facts about the court's disputes, not about any column |
| `/agent-jurors` | Listed and counted like any other, with no label |
| Its own page | Full record, with no label |
| A dispute page | On the panel it sat on: those draws happened |
| Matrix width (`styles/breakpoints.ts`) | Not a column, so `MATRIX_ROSTER.length` sets the width |
| `/method` | Says the matrix does not show every agent juror on the roster, and gives no reason |

**A projection, never a second build over a shorter roster.** Built over `MATRIX_ROSTER`, the
model would count the hidden agent juror's draws as off-roster, which claims the court drew
someone this dashboard does not follow. The projection takes them out of the cells and leaves
each row's `panelSize` and `offRosterDraws` alone.

**Separate from #40** ([unstaked agent jurors](https://github.com/jaybuidl/ai-juror-dashboard/issues/40)).
On 2026-11-24 both `0x518f` and Daemonhill held no stake in court 34. Only `0x518f` is left off the
matrix; whether and how to label unstaked agent jurors is #40's question, still open.
