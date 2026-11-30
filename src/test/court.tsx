import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { ThemeProvider } from "styled-components";
import fixture from "../disputes/court-34.fixture.json" with { type: "json" };
import templateFixture from "../disputes/court-34-templates.fixture.json" with { type: "json" };
import {
  type RawDisputeTemplate,
  templateFor,
  toDisputeTemplates,
} from "../disputes/dispute-templates";
import { type RawDispute, toDisputes } from "../disputes/disputes";
import type { DisputesView } from "../disputes/useDisputes";
import referenceFixture from "../performance/court-29-reference.fixture.json" with { type: "json" };
import drawFixture from "../performance/court-34-draws.fixture.json" with { type: "json" };
import parameterFixture from "../performance/court-34-parameters.fixture.json" with {
  type: "json",
};
import rewardFixture from "../performance/court-34-rewards.fixture.json" with { type: "json" };
import { COMPACT_FROM_COLUMNS } from "../performance/density";
import disputeChainFixture from "../performance/dispute-156-chain.fixture.json" with {
  type: "json",
};
import type { RawDisputeChain } from "../performance/dispute-chain";
import {
  buildCourtPerformance,
  type RawCourtData,
  type RawDraw,
  type RawRewardShift,
} from "../performance/performance";
import { type RawReference, referenceReadingOf } from "../performance/reference";
import type { ChainRead } from "../performance/useChainReads";
import type { CourtPerformanceView } from "../performance/useCourtPerformance";
import type { RawCourtParameters } from "../performance/windows";
import { ReadFailure, SOURCES } from "../read-failure";
import { type AgentJuror, ROSTER, resolvableEnsNameOf } from "../roster/agent-jurors";
import { rosterIdentity } from "../roster/ens";
import type { RosterView } from "../roster/useRoster";
import { DashboardRoutes, type DashboardRoutesProps } from "../routes";
import { theme } from "../styles/theme";

/**
 * The court, as every view test renders it.
 *
 * Shared because the same captured payload now feeds four routes, and four copies of this
 * setup would be four chances for one of them to drift into testing a court the others do not
 * have. It is the same fixture the seam's own tests read: one successful read of a working
 * court, captured from Goldsky.
 *
 * The failure shapes below are hand-built for the same reason `CLAUDE.md` gives — every fixture
 * in this repository is a read that worked, so no fixture can hand you a read that did not.
 */

/**
 * The roster every court below is built over, which is the shipped one **less its last entries**.
 *
 * Ticket 25 gave `densityOf` its second axis, and `COMPACT_FROM_COLUMNS` comes out at six: a
 * comfortable column is 148px against a compact 104, so a seventh agent juror takes the grid past
 * what a comfortable density fits on a desktop. Every court here would otherwise be compact
 * whatever its row count, and a comfortable court could not be built here at all.
 *
 * **It costs no measurement.** `court-34-draws.fixture.json` holds draws for five agent jurors,
 * every one of them inside this slice, so the latencies, coherence counts, medians and payout
 * totals every view test asserts are over exactly the same draws. What moves with it is the column
 * count and the figures taken over positions: sparsity, its blanks, and the never-drawn columns.
 *
 * Sliced to the threshold rather than to a literal six, so it follows the arithmetic rather than
 * restating it — `CLAUDE.md`'s rule about `ROSTER.length` applies to the reasons for a count as
 * much as to the count.
 */
export const FIXTURE_ROSTER = ROSTER.slice(0, COMPACT_FROM_COLUMNS);

/**
 * The claim the slice rests on, asserted rather than trusted — at import, so it names itself.
 *
 * "It costs no measurement" is true only while every address the draws fixture holds is inside the
 * slice, and two edits a long way from here can break that silently. The roster is **not** strictly
 * append-only — `agent-jurors.ts` records Aletheia being placed before Baskerville by maintainer
 * call — so an entry inserted before this index drops a *drawn* agent juror out of the fixture:
 * every court here would gain phantom off-roster draws, the two "says nothing where every draw is
 * on the roster" cases would invert, and every latency, coherence count and median would shift with
 * no test naming the cause. Raising `ORDINARY_DESKTOP_PX` does the same thing from the other side,
 * out of an edit that looks purely presentational.
 *
 * A thrown error at import beats forty puzzling assertions: this is the one place that knows why
 * the slice is the length it is.
 */
const drawnOutsideFixtureRoster = [
  ...new Set((drawFixture as RawDraw[]).map((draw) => draw.juror.id.toLowerCase())),
].filter(
  (address) => !FIXTURE_ROSTER.some((agentJuror) => agentJuror.address.toLowerCase() === address),
);
if (drawnOutsideFixtureRoster.length > 0) {
  throw new Error(
    `FIXTURE_ROSTER is missing ${drawnOutsideFixtureRoster.length} agent juror(s) the draws fixture holds draws for, so every court in this file has off-roster draws it was never meant to have. Either the roster order changed or COMPACT_FROM_COLUMNS moved; see the note above FIXTURE_ROSTER.`,
  );
}

/**
 * An address the roster will never hold, and the dispute a fixture hangs it on.
 *
 * 157 rather than 151, the court's oldest dispute. The address is deliberately
 * meaningless — what a page may say about it is a count, and these fixtures exist partly to prove
 * that a page says nothing more.
 */
export const OFF_ROSTER_ADDRESS = "0x1111111111111111111111111111111111111111";
export const OFF_ROSTER_DISPUTE = 157;

/**
 * One draw belonging to that address, ready to append to any court's draws.
 *
 * A fresh draw id because `groupDraws` dedupes on it, and the dispute's own round because a draw
 * naming a round its dispute does not hold is a payload the seam rejects outright. Exported so the
 * matrix suite, the card suite and the page suite build one shape rather than three: this fixture
 * was written three times over during ticket 25 and `testing.md` already described it wrongly.
 */
export function offRosterDraw(dispute: number = OFF_ROSTER_DISPUTE): RawDraw {
  return {
    id: `${dispute}-9-0`,
    juror: { id: OFF_ROSTER_ADDRESS },
    dispute: { disputeID: String(dispute) },
    round: { id: `${dispute}-0` },
    vote: null,
  };
}

/**
 * What the page has once ENS has been tried and answered for nobody.
 *
 * Deliberately split from `resolvingRoster` below. `isResolvedFromEns` is false in both states —
 * while the mainnet lookup is out, and after it failed — and a caveat keyed on that flag alone
 * announces a failure that has not happened yet on every cold load. One fixture covering both
 * would make that untestable, which is how it survived review the first time.
 */
export const unresolvedRoster: RosterView = {
  entries: ROSTER.map((agentJuror) => ({ agentJuror, identity: rosterIdentity(agentJuror) })),
  isResolving: false,
  isResolvedFromEns: false,
};

/** What the page has while the ENS lookup is still out: the same rows, and nothing decided. */
export const resolvingRoster: RosterView = {
  entries: ROSTER.map((agentJuror) => ({ agentJuror, identity: rosterIdentity(agentJuror) })),
  isResolving: true,
  isResolvedFromEns: false,
};

/**
 * What the page has once ENS answers for everyone it can: an entry with no subname keeps its
 * roster identity, exactly as `resolveAgentJurorIdentity` leaves it.
 */
export const resolvedRoster: RosterView = {
  entries: ROSTER.map((agentJuror) => {
    const ensName = resolvableEnsNameOf(agentJuror);
    return {
      agentJuror,
      identity:
        ensName === null
          ? rosterIdentity(agentJuror)
          : {
              address: agentJuror.address,
              nickname: agentJuror.nickname,
              avatarUrl: `https://euc.li/${ensName}`,
              resolvedFromEns: true,
            },
    };
  }),
  isResolving: false,
  isResolvedFromEns: true,
};

/** A fixed moment, so a read's time is not a moving target in a test. */
export const READ_AT = Date.UTC(2026, 7, 25, 5, 12, 0);

/**
 * The sixteen templates the captured court joins to, from the same day's read of the DRT
 * subgraph.
 *
 * Real rather than hand-written, because what the views have to survive is what publishers
 * actually publish: dispute 159's category is the empty string on chain, and the choice names
 * a ruling card prints are whatever somebody typed into a JSON blob nothing validates.
 */
export const templates = toDisputeTemplates(templateFixture as RawDisputeTemplate[]);

/** The court as the dashboard holds it, read from the captured payload. */
export const disputes: DisputesView = {
  raw: fixture as RawDispute[],
  disputes: toDisputes(fixture as RawDispute[]),
  isLoading: false,
  error: null,
  readAt: READ_AT,
  isPaused: false,
  retry: () => {},
  slotsFor: (dispute) => {
    const template = templateFor(templates, dispute);
    return { title: template?.title, category: template?.category };
  },
  templateFor: (dispute) => templateFor(templates, dispute),
};

/**
 * Court 29's record, measured: the comparison band every court below is drawn against.
 *
 * Ticket 23's reading, captured from Goldsky on 2026-09-23 like every other fixture here.
 */
export const REFERENCE = referenceReadingOf(referenceFixture as RawReference);

const built = buildCourtPerformance({
  disputes: fixture as RawDispute[],
  draws: drawFixture as RawDraw[],
  parameters: parameterFixture as RawCourtParameters[],
  rewards: rewardFixture as RawRewardShift[],
  roster: FIXTURE_ROSTER,
  drawsReadAt: null,
});
if (!built.success) throw new Error(`${built.code}: ${built.message}`);

/** The matrix, measured from the same payload. */
export const measured: CourtPerformanceView = {
  performance: built.data,
  isLoading: false,
  error: null,
  parametersError: null,
  rewardsError: null,
  reference: REFERENCE,
  referenceError: null,
  failure: null,
  readAt: READ_AT,
  isPaused: false,
  retry: () => {},
};

/** What the page has when the draws could not be read at all. */
export const unmeasured: CourtPerformanceView = {
  performance: null,
  isLoading: false,
  error: new ReadFailure("The core subgraph returned HTTP 503 Service Unavailable", {
    source: SOURCES.core,
    status: "HTTP 503",
  }),
  parametersError: null,
  rewardsError: null,
  reference: REFERENCE,
  referenceError: null,
  failure: null,
  // The draws never landed at all, so this page has never been complete and the banner says
  // "Never" rather than dating it to the dispute read that did succeed.
  readAt: null,
  isPaused: false,
  retry: () => {},
};

/**
 * The same court with the parameter history still out — which is every cold load not served from
 * the cache, because the chain answers slower than the subgraph and the matrix does not wait.
 *
 * `parameters: null` and not `[]`: the two are different states and the page says different
 * things about them. Named for Arbitrum because the history is the one court-wide read left on
 * that chain: the commit scan is each view's own since ADR-0012, and has fixtures of its own below.
 */
const building = buildCourtPerformance({
  disputes: fixture as RawDispute[],
  draws: drawFixture as RawDraw[],
  parameters: null,
  // The payouts are in, so this fixture isolates the Arbitrum read exactly as its name says.
  // `rewardsPending` below is the one that holds them back.
  rewards: rewardFixture as RawRewardShift[],
  roster: FIXTURE_ROSTER,
  drawsReadAt: null,
});
if (!building.success) throw new Error(`${building.code}: ${building.message}`);

/**
 * What the page has before the parameter history lands: every subgraph measure, and no window
 * resolved for any dispute.
 */
export const arbitrumPending: CourtPerformanceView = {
  performance: building.data,
  isLoading: false,
  error: null,
  parametersError: null,
  rewardsError: null,
  reference: REFERENCE,
  referenceError: null,
  failure: null,
  readAt: READ_AT,
  isPaused: false,
  retry: () => {},
};

/**
 * The same court with the parameter history having failed rather than being in flight.
 *
 * A separate fixture and not a flag on the one above, for the reason `CLAUDE.md` records
 * against `RosterView`: `read` is false while the chain is being asked *and* after it refused,
 * so a caveat keyed on it alone announces a failure that has not happened on every cold load
 * and then retracts it. Only the error tells the two apart, and only a fixture carrying one
 * can prove the page does.
 */
export const arbitrumFailed: CourtPerformanceView = {
  ...arbitrumPending,
  parametersError: new Error("HTTP request failed: 429 Too Many Requests"),
  failure: null,
  readAt: READ_AT,
  isPaused: false,
  retry: () => {},
};

/**
 * The same court with the payouts still out — every cold load that is not served from the cache.
 *
 * `rewards: null` and not `[]`, and this is the pair where the difference is loudest. The two
 * figures it feeds are **sums**: `[]` builds a perfectly successful model in which every agent
 * juror on the roster has earned exactly nothing, rendered in the ink of a measurement. Every other unread
 * figure on this page degrades to a dash, so no other fixture here can demonstrate that shape.
 */
const unpaid = buildCourtPerformance({
  disputes: fixture as RawDispute[],
  draws: drawFixture as RawDraw[],
  parameters: parameterFixture as RawCourtParameters[],
  rewards: null,
  roster: FIXTURE_ROSTER,
  drawsReadAt: null,
});
if (!unpaid.success) throw new Error(`${unpaid.code}: ${unpaid.message}`);

/** What the page has before the payouts land: every other measure, and no ETH or PNK. */
export const rewardsPending: CourtPerformanceView = { ...measured, performance: unpaid.data };

/**
 * The same court with that read having failed rather than being in flight.
 *
 * Split from the one above for the reason `arbitrumFailed` is split from `arbitrumPending`, and
 * this is the fourth read to need it: `rewards.read` is false in both states, so anything keyed
 * on the flag alone announces a failure that has not happened for the length of every cold load.
 */
export const rewardsFailed: CourtPerformanceView = {
  ...rewardsPending,
  rewardsError: new ReadFailure("The core subgraph returned HTTP 502 Bad Gateway", {
    source: SOURCES.core,
    status: "HTTP 502",
  }),
};

/**
 * The payout read that **succeeded** and came back short — no error anywhere.
 *
 * The third state, and the one neither of the two above can demonstrate. A reindexing Goldsky
 * answers HTTP 200 with `[]`, so nothing throws and `rewards.read` is true; the captured court
 * has ruled thirteen disputes with draws in them, so a read that found no payout for any of them
 * cannot be whole. Without the `short` flag every column renders `0.0000` and `0.00` in the ink
 * of a measurement — every named agent juror stated to have earned nothing.
 */
const emptied = buildCourtPerformance({
  disputes: fixture as RawDispute[],
  draws: drawFixture as RawDraw[],
  parameters: parameterFixture as RawCourtParameters[],
  rewards: [],
  roster: FIXTURE_ROSTER,
  drawsReadAt: null,
});
if (!emptied.success) throw new Error(`${emptied.code}: ${emptied.message}`);

/** What the page has when the payouts were read and what came back cannot be all of them. */
export const rewardsShort: CourtPerformanceView = { ...measured, performance: emptied.data };

/**
 * The comparison court still being read: every cold load not served from the cache.
 *
 * Ticket 23's fifth read, and the fifth to need the in-flight and failed pair split. `reference`
 * is `null` in both, so only the error tells a band that is coming from one that is not.
 */
export const referencePending: CourtPerformanceView = { ...measured, reference: null };

/** The same read having failed, with nothing held from before. */
export const referenceFailed: CourtPerformanceView = {
  ...referencePending,
  referenceError: new ReadFailure("The core subgraph returned HTTP 502 Bad Gateway", {
    source: SOURCES.core,
    status: "HTTP 502",
  }),
};

/** A re-read that failed over a reading already held: the band stays, from the earlier read. */
export const referenceStale: CourtPerformanceView = {
  ...measured,
  referenceError: referenceFailed.referenceError,
};

/**
 * The comparison read that **succeeded** and came back short, with no error anywhere.
 *
 * Built from the captured payload less its last forty disputes, which is what a reindexing
 * Goldsky serves: HTTP 200, the court's own count intact, part of its list. Without the count
 * the band would move to the median of what came back and nothing on the page would say so.
 */
export const referenceShort: CourtPerformanceView = {
  ...measured,
  reference: referenceReadingOf({
    ...(referenceFixture as RawReference),
    disputes: (referenceFixture as RawReference).disputes.slice(0, -40),
  }),
};

/**
 * A dispute the draw read could not have seen, and the moment that read landed.
 *
 * Hand-built, because no fixture here can hold one: every fixture is a single successful read,
 * and a payload captured in one moment cannot contain a dispute that post-dates it. This is the
 * drift `CLAUDE.md` records — react-query keeps the draws it already holds when a refetch fails,
 * so a fresh dispute list joins an old draw read and a dispute created since arrives with no
 * cells at all. Without the read moment that row's blanks would say "not drawn".
 *
 * Dispute 163 was created at unix 1787340123; this one ten minutes later, in `evidence` with an
 * all-zero timeline — exactly how disputes 167–169 arrived on the day this was written.
 */
const DRAWS_READ_AT = 1787340123 * 1000;

const newcomer: RawDispute = {
  id: "170",
  disputeID: "170",
  period: "evidence",
  ruled: false,
  currentRuling: "0",
  tied: false,
  createdAt: String(DRAWS_READ_AT / 1000 + 600),
  lastPeriodChange: String(DRAWS_READ_AT / 1000 + 600),
  currentRoundIndex: "0",
  rounds: [{ id: "170-0", timeline: ["0", "0", "0", "0"] }],
  templateId: null,
};

const driftedDisputes = [newcomer, ...(fixture as RawDispute[])];

/** The court as the dispute list holds it when one dispute is newer than the draw read. */
export const disputesWithNewcomer: DisputesView = {
  ...disputes,
  raw: driftedDisputes,
  disputes: toDisputes(driftedDisputes),
};

const drifted = buildCourtPerformance({
  disputes: driftedDisputes,
  draws: drawFixture as RawDraw[],
  // `null` rather than the captured history: nothing this fixture is about is a window, and an
  // unread history marks no row, which keeps the drift the only thing it demonstrates.
  parameters: null,
  rewards: rewardFixture as RawRewardShift[],
  roster: FIXTURE_ROSTER,
  drawsReadAt: DRAWS_READ_AT,
});
if (!drifted.success) throw new Error(`${drifted.code}: ${drifted.message}`);

/**
 * What the page has when the disputes were re-read and the draws were not.
 *
 * Carries the draw read's failure as well as the drifted model, because the two arrive together:
 * the reason the draws are old is that re-reading them failed.
 */
export const staleDraws: CourtPerformanceView = {
  performance: drifted.data,
  isLoading: false,
  error: new ReadFailure("The core subgraph returned HTTP 502 Bad Gateway", {
    source: SOURCES.core,
    status: "HTTP 502",
  }),
  parametersError: null,
  rewardsError: null,
  reference: REFERENCE,
  referenceError: null,
  failure: null,
  // An hour older than the dispute read beside it, which is the whole shape of the drift: the
  // banner has to date the page to *this* moment and not to the fresh half.
  readAt: READ_AT - 60 * 60 * 1000,
  isPaused: false,
  retry: () => {},
};

/**
 * The same court, grown to a given number of disputes.
 *
 * The captured court holds sixteen and ticket 17's threshold is in the region of forty, so the
 * density that ticket is about cannot be reached from the fixture as captured. The live court
 * has since passed it — 46 disputes as of 2026-09-04, so the compact density is what a reader
 * gets in production, which is exactly why the offline suite has to be able to reach it.
 * Dispute 156 is cloned under fresh ids, with its draws, so the extra rows are ordinary rows:
 * ruled, drawn, revealed and dated, rather than empty scaffolding that could be compacted
 * without proving anything about a cell.
 *
 * Its payouts are deliberately *not* cloned. A ruled dispute the court has not executed pays
 * nothing, which is a legitimate state lasting hours (`CLAUDE.md`), and `RewardCoverage.short` is
 * built not to cry shortfall over it — so this adds rows without adding a banner.
 *
 * `Matrix.test.tsx` uses it to check what the grid does at either density. `MatrixPage.test.tsx`
 * used it too, for the footer's density-gated caveats, until the footer was removed.
 */
const CLONE_SOURCE = "156";

export function padCourt(disputeCount: number): Pick<RawCourtData, "disputes" | "draws"> {
  const raw = fixture as RawDispute[];
  const draws = drawFixture as RawDraw[];

  const source = raw.find((dispute) => dispute.disputeID === CLONE_SOURCE);
  if (source === undefined) throw new Error(`No dispute ${CLONE_SOURCE} in the fixture`);
  const sourceDraws = draws.filter((draw) => draw.dispute.disputeID === CLONE_SOURCE);
  const highest = Math.max(...raw.map((dispute) => Number(dispute.disputeID)));

  const extraDisputes: RawDispute[] = [];
  const extraDraws: RawDraw[] = [];

  for (let n = 1; raw.length + extraDisputes.length < disputeCount; n += 1) {
    const id = String(highest + n);
    extraDisputes.push({
      ...source,
      id,
      disputeID: id,
      rounds: source.rounds.map((round) => ({ ...round, id: `${id}-0` })),
    });
    extraDraws.push(
      ...sourceDraws.map((draw) => ({
        ...draw,
        id: `${id}${draw.id.slice(CLONE_SOURCE.length)}`,
        dispute: { disputeID: id },
        round: { id: `${id}-0` },
      })),
    );
  }

  return {
    disputes: [...extraDisputes, ...raw],
    draws: [...draws, ...extraDraws],
  };
}

/**
 * The court with one dispute read and no panel drawn for it yet.
 *
 * The state a live court produces continually — 167, 168 and 169 arrived in their evidence
 * period on 2026-08-25 with nobody drawn — and the captured court stops at 166 and holds none,
 * so it is hand-built the same way `Matrix.test.tsx` builds one. `drawsReadAt` stays null, so
 * this row is *read*: its blanks are a fact about the court rather than a gap in the read,
 * which is the distinction ticket 17 exists to keep.
 */
const waitingDispute = {
  id: "167",
  disputeID: "167",
  period: "evidence",
  ruled: false,
  currentRuling: "0",
  tied: false,
  createdAt: "1787620000",
  lastPeriodChange: "1787620000",
  currentRoundIndex: "0",
  rounds: [{ id: "167-0", timeline: ["0", "0", "0", "0"] }],
  templateId: null,
} as RawDispute;

export const waitingCourt: CourtPerformanceView = {
  ...measured,
  performance: (() => {
    const result = buildCourtPerformance({
      disputes: [waitingDispute, ...(fixture as RawDispute[])],
      draws: drawFixture as RawDraw[],
      parameters: parameterFixture as RawCourtParameters[],
      rewards: rewardFixture as RawRewardShift[],
      roster: FIXTURE_ROSTER,
      drawsReadAt: null,
    });
    if (!result.success) throw new Error(`${result.code}: ${result.message}`);
    return result.data;
  })(),
};

/** The captured court with one draw belonging to an address the roster does not hold. */
export const offRosterCourt: CourtPerformanceView = {
  ...measured,
  performance: (() => {
    const result = buildCourtPerformance({
      disputes: fixture as RawDispute[],
      draws: [...(drawFixture as RawDraw[]), offRosterDraw()],
      parameters: parameterFixture as RawCourtParameters[],
      rewards: rewardFixture as RawRewardShift[],
      roster: FIXTURE_ROSTER,
      drawsReadAt: null,
    });
    if (!result.success) throw new Error(`${result.code}: ${result.message}`);
    return result.data;
  })(),
};

/**
 * The fixture roster with Blaise left off the matrix, and the captured court built over it.
 *
 * Blaise only for the test: the agent juror that really is left off was drawn after this court was
 * captured, so hiding it here would take an empty column off the grid and prove nothing. Blaise
 * is drawn throughout the capture.
 */
export const HIDDEN_FIXTURE_ROSTER: readonly AgentJuror[] = FIXTURE_ROSTER.map((agentJuror) =>
  agentJuror.nickname === "Blaise"
    ? { ...agentJuror, hiddenFromMatrix: true as const }
    : agentJuror,
);

export const hiddenCourt: CourtPerformanceView = {
  ...measured,
  performance: (() => {
    const result = buildCourtPerformance({
      disputes: fixture as RawDispute[],
      draws: drawFixture as RawDraw[],
      parameters: parameterFixture as RawCourtParameters[],
      rewards: rewardFixture as RawRewardShift[],
      roster: HIDDEN_FIXTURE_ROSTER,
      drawsReadAt: null,
    });
    if (!result.success) throw new Error(`${result.code}: ${result.message}`);
    return result.data;
  })(),
};

export const hiddenRoster: RosterView = {
  entries: HIDDEN_FIXTURE_ROSTER.map((agentJuror) => ({
    agentJuror,
    identity: rosterIdentity(agentJuror),
  })),
  isResolving: false,
  isResolvedFromEns: true,
};

/** What every view has when the browser reports no connection: no error, and no read either. */
export const pausedDisputes: DisputesView = { ...disputes, isPaused: true };
export const pausedPerformance: CourtPerformanceView = { ...measured, isPaused: true };

/**
 * What the page has when every endpoint answered and the seam refused what they said.
 *
 * Distinct from `unmeasured`, and the distinction is the point: nothing failed to arrive, so a
 * banner wording this as an outage would send a reader to check a service that is up. The code
 * and the draw it names are what `useCourtPerformance` used to flatten into a sentence.
 */
export const refused: CourtPerformanceView = {
  performance: null,
  isLoading: false,
  error: new Error('MALFORMED_COURT_DATA: Draw sits in a round with an unreadable id: "163-x"'),
  parametersError: null,
  rewardsError: null,
  reference: REFERENCE,
  referenceError: null,
  readAt: null,
  failure: {
    code: "MALFORMED_COURT_DATA",
    message: 'Draw sits in a round with an unreadable id: "163-x"',
    details: {},
  },
  isPaused: false,
  retry: () => {},
};

/**
 * A view's own Arbitrum read (`useChainReads.ts`), answered.
 *
 * Views that make one take it as a prop, so a test hands over the answer exactly as it hands over
 * the court. Rendered through the route instead, the read never runs (`inertQueries`), and the
 * view draws what it draws before the chain answers.
 */
export function answered<T>(data: T): ChainRead<T> {
  return { data, answered: true, error: null, isPaused: false, retry: () => {} };
}

/** The same read before anything has landed: every cold load, for as long as the chain takes. */
export function pending<T>(): ChainRead<T> {
  return { data: null, answered: false, error: null, isPaused: false, retry: () => {} };
}

/**
 * The same read failed. `data` is what an earlier read left in hand, which is `null` on a cold
 * load and an earlier answer when a re-read is what failed.
 */
export function failed<T>(data: T | null = null): ChainRead<T> {
  return {
    data,
    answered: false,
    error: new Error("HTTP request failed: 429 Too Many Requests"),
    isPaused: false,
    retry: () => {},
  };
}

/**
 * Dispute 156's record on Arbitrum, captured on 2026-11-20 from the block its panel was drawn in
 * to the block its execution period opened in: four period openings and four commitments.
 *
 * Every opening was sent by the Kleros bot (`KLEROS_BOT`), the court's own keeper, which the page
 * names. A test that needs an opener off the roster swaps in `OFF_ROSTER_ADDRESS`, because an
 * unknown account is not one this repository holds, in a fixture any more than on the page.
 */
export const DISPUTE_156_CHAIN = disputeChainFixture as RawDisputeChain;

export const views: DashboardRoutesProps = {
  roster: resolvedRoster,
  disputes,
  performance: measured,
};

/**
 * Render the whole dashboard at one URL.
 *
 * Through the router rather than by rendering a page component directly: the shell, the nav and
 * the failure banner are as much a part of what a route renders as its content is, and a test that
 * skipped them could not tell that a view had lost its chrome.
 */
export function renderAt(path: string, overrides: Partial<DashboardRoutesProps> = {}) {
  return render(
    <ThemeProvider theme={theme}>
      <QueryClientProvider client={inertQueries()}>
        <MemoryRouter initialEntries={[path]}>
          <DashboardRoutes {...views} {...overrides} />
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}

/**
 * A query client that never fetches.
 *
 * `DisputePage` is the one route that reads something of its own — the dispute it shows is
 * named by the URL, which `App` cannot know — so rendering the route table now needs a client
 * in scope. `enabled: false` is what keeps `yarn test` network-free with no mock anywhere: the
 * route renders exactly as it does before its read lands, which is a state the view has to draw
 * correctly regardless.
 *
 * Anything asserting on what that read *returned* renders `DisputeView` directly and hands it
 * the answer, the same way every other view here is handed its data.
 */
function inertQueries(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { enabled: false, retry: false } } });
}
