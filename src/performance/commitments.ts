import type { DisputeRound } from "../disputes/disputes";

/**
 * When a commitment was published, joined to the draw that published it.
 *
 * `ClassicVote.commited` is a boolean and nothing in the core subgraph records *when* a
 * commitment was published, so the moment is the timestamp of the block its `CommitCast` log
 * sits in (ADR-0004). That read is Arbitrum's, and since ADR-0012 it is made for one dispute, by
 * the page that shows its timeline; the court model reads none of it, so nothing here is in
 * `buildCourtPerformance`. What is here is the join, pure and below the seam like every other
 * derivation, apart from the timeline that uses it so it can be tested on its own.
 *
 * Tolerant where the court seam is strict, and deliberately: a commitment that cannot be read
 * costs one moment, never a page. An entry this cannot believe is dropped, and the draw it
 * belonged to then counts as not found in the timeline's shortfall, which is how the page says so.
 */

/**
 * One `CommitCast` log, reduced to the three things a moment needs.
 *
 * Strings, like every other raw shape here, so the join validates them itself and a captured
 * payload stays plain JSON. There is no round on the event: an agent juror drawn again on appeal
 * commits again under the same dispute-and-juror key, which is why `commitsIn` selects by round.
 */
export type RawCommitCast = {
  disputeID: string;
  /** Checksummed, as the chain returns it — never as The Graph lowercases it. */
  juror: string;
  /** Unix seconds, from the block the commitment was mined in. */
  timestamp: string;
};

/** Same canonical-decimal guard as the rest of the model, and for the same reason. */
const CANONICAL_DECIMAL = /^(0|[1-9]\d*)$/;

/** The join key: a dispute and an address, lowercased because The Graph lowercases and the chain checksums. */
export function commitKey(disputeId: number, address: string): string {
  return `${disputeId}/${address.toLowerCase()}`;
}

/**
 * Every commitment read, keyed by dispute and lowercased address, each key's moments ascending.
 *
 * Several moments can share a key: the event carries no round, and an agent juror drawn again on
 * appeal commits again. They are sorted so `commitsIn` can pick the ones belonging to a round.
 */
export function commitsByDraw(commits: readonly RawCommitCast[]): Map<string, number[]> {
  const byDraw = new Map<string, number[]>();

  for (const commit of commits) {
    if (!CANONICAL_DECIMAL.test(commit.disputeID) || !CANONICAL_DECIMAL.test(commit.timestamp)) {
      continue;
    }
    const key = commitKey(Number(commit.disputeID), commit.juror);
    const timestamp = Number(commit.timestamp);

    const moments = byDraw.get(key);
    if (moments === undefined) byDraw.set(key, [timestamp]);
    else moments.push(timestamp);
  }

  for (const moments of byDraw.values()) moments.sort((a, b) => a - b);
  return byDraw;
}

/**
 * Every commitment a draw published in its round, oldest first: the moments in the round's commit
 * period, from its opening to the vote period's (or without an end while commit is still open).
 *
 * A later round opens its commit period after this round's vote period opened, so the window
 * holds this round's commitments and no other round's — and bounding it this way makes a negative
 * latency structurally impossible rather than something to detect afterwards. A commitment that
 * predates the round is an earlier round's, which is why this returns an empty list rather than
 * failing.
 *
 * All of them, and not only the first. The deployed kit (v0.12.0) lets a juror commit the same
 * vote ID again (`_castCommit` overwrites the hash) and counts each call toward `totalCommitted`,
 * so a second commitment is what closes a commit period early and holds a vote period open.
 * Dispute 181 is the case: 007 committed vote ID 2 at 19:22:20 and again at 19:24:41 (#48). A
 * later log can also be a draw of several vote IDs committed in two transactions, each counted
 * once; the vote IDs are not kept, so the two are not told apart, and either is a commitment the
 * juror published again. The first is still the moment the cell's `●○` stage begins, and the one
 * the subgraph's own `commited` flag turns on at.
 */
export function commitsIn(
  moments: readonly number[] | undefined,
  round: DisputeRound | undefined,
): number[] {
  if (moments === undefined || round === undefined || round.commitOpenedAt === null) return [];

  const opened = round.commitOpenedAt;
  // At the vote opening and not before it: a commitment and the `passPeriod` after it can share a
  // block, and so a second.
  const closed = round.voteOpenedAt ?? Number.POSITIVE_INFINITY;
  return moments.filter((moment) => moment >= opened && moment <= closed);
}
