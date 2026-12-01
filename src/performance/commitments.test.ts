import { describe, expect, it } from "vitest";
import type { DisputeRound } from "../disputes/disputes";
import { commitKey, commitsByDraw, commitsIn, type RawCommitCast } from "./commitments";

/**
 * The join between a commitment's log and the draw that published it, which the dispute timeline
 * uses (ADR-0012). The chain checksums an address and The Graph lowercases it; the log carries no
 * round; and a malformed log must cost one moment rather than a page.
 */

const BLAISE = "0x57eb05d4dfFAc43A0C52B42C47a4E7d1838725Ea";

function rawCommit(overrides: Partial<RawCommitCast> = {}): RawCommitCast {
  return { disputeID: "163", juror: BLAISE, timestamp: "1787342880", ...overrides };
}

function round(
  index: number,
  commitOpenedAt: number | null,
  voteOpenedAt: number | null = null,
): DisputeRound {
  return {
    index,
    commitOpenedAt,
    voteOpenedAt,
    appealOpenedAt: null,
    executionOpenedAt: null,
  } as DisputeRound;
}

describe("commitsByDraw", () => {
  it("joins the chain's checksummed address to the subgraph's lowercased one", () => {
    const byDraw = commitsByDraw([rawCommit({ juror: BLAISE.toUpperCase().replace("0X", "0x") })]);

    expect(byDraw.get(commitKey(163, BLAISE.toLowerCase()))).toEqual([1787342880]);
  });

  it("orders several commitments under one key, oldest first", () => {
    const byDraw = commitsByDraw([
      rawCommit({ timestamp: "1030" }),
      rawCommit({ timestamp: "40" }),
    ]);

    expect(byDraw.get(commitKey(163, BLAISE))).toEqual([40, 1030]);
  });

  it("drops a commitment it cannot read rather than guessing at it", () => {
    const byDraw = commitsByDraw([rawCommit({ timestamp: "1e9" }), rawCommit({ disputeID: "01" })]);

    expect(byDraw.size).toBe(0);
  });
});

describe("commitsIn", () => {
  it("takes the commitments in the round's commit period, and no other round's", () => {
    // The log carries a dispute and a juror and no round, so an agent juror drawn twice has two
    // commitments under one key. Taking the wrong one dates a round-1 draw against round 0.
    expect(commitsIn([40, 1030], round(1, 1000))).toEqual([1030]);
    expect(commitsIn([40, 1030], round(0, 1, 500))).toEqual([40]);
  });

  it("keeps a second commitment in the same round, oldest first", () => {
    // Dispute 181: 007 committed vote ID 2 at 19:22:20 and again at 19:24:41 (#48).
    expect(commitsIn([1030, 1171], round(0, 1000, 2000))).toEqual([1030, 1171]);
  });

  it("keeps a commitment in the same second as the vote period opening", () => {
    expect(commitsIn([500], round(0, 1, 500))).toEqual([500]);
  });

  it("never selects a commitment that predates the round, so nothing is ever negative", () => {
    expect(commitsIn([1787342000], round(0, 1787342856))).toEqual([]);
  });

  it("has nothing to say about a round whose commit period has not opened", () => {
    expect(commitsIn([1787342880], round(0, null))).toEqual([]);
    expect(commitsIn([1787342880], undefined)).toEqual([]);
    expect(commitsIn(undefined, round(0, 1))).toEqual([]);
  });
});
