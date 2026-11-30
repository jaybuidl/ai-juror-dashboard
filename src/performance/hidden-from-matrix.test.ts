import { describe, expect, it } from "vitest";
import disputeFixture from "../disputes/court-34.fixture.json" with { type: "json" };
import type { RawDispute } from "../disputes/disputes";
import { type AgentJuror, MATRIX_ROSTER, ROSTER } from "../roster/agent-jurors";
import drawFixture from "./court-34-draws.fixture.json" with { type: "json" };
import parameterFixture from "./court-34-parameters.fixture.json" with { type: "json" };
import rewardFixture from "./court-34-rewards.fixture.json" with { type: "json" };
import { withoutHidden } from "./hidden-from-matrix";
import {
  buildCourtPerformance,
  type CourtPerformance,
  type RawDraw,
  type RawRewardShift,
} from "./performance";
import type { RawCourtParameters } from "./windows";

function buildOver(roster: readonly AgentJuror[]): CourtPerformance {
  const result = buildCourtPerformance({
    disputes: disputeFixture as RawDispute[],
    draws: drawFixture as RawDraw[],
    parameters: parameterFixture as RawCourtParameters[],
    rewards: rewardFixture as RawRewardShift[],
    roster,
    drawsReadAt: null,
  });
  if (!result.success) throw new Error(`${result.code}: ${result.message}`);
  return result.data;
}

/**
 * Blaise is hidden here only for the test, because the captured court predates the one agent
 * juror that really is hidden: its four draws are not in this fixture, so hiding it would
 * project nothing out. Blaise is drawn throughout the capture, which is what makes it a fair test.
 */
const BLAISE = 1;
const rosterWithBlaiseHidden = ROSTER.map((agentJuror, column) =>
  column === BLAISE ? { ...agentJuror, hiddenFromMatrix: true as const } : agentJuror,
);
/** Blaise, and whoever the shipped roster hides already. */
const isOut = (column: number) => rosterWithBlaiseHidden[column]?.hiddenFromMatrix === true;
const outCount = rosterWithBlaiseHidden.filter((agentJuror) => agentJuror.hiddenFromMatrix).length;

describe("withoutHidden", () => {
  const whole = buildOver(rosterWithBlaiseHidden);
  const projected = withoutHidden(whole);

  it("takes the hidden agent juror's column out and leaves the order of the rest alone", () => {
    expect(projected.agentJurors.map((agentJuror) => agentJuror.nickname)).toEqual(
      ROSTER.filter((_, column) => !isOut(column)).map((agentJuror) => agentJuror.nickname),
    );
    expect(projected.marginals).toHaveLength(projected.agentJurors.length);
    for (const row of projected.rows) expect(row.cells).toHaveLength(projected.agentJurors.length);
  });

  it("moves no draw from one column to another", () => {
    // The join is by index, so a projection that kept the wrong indices would put one agent
    // juror's draws under another's avatar with every count still adding up.
    for (const [index, row] of projected.rows.entries()) {
      for (const [column, cell] of row.cells.entries()) {
        if (cell !== null) {
          expect(cell.agentJuror.address).toBe(projected.agentJurors[column]?.address);
        }
      }
      const original = whole.rows[index];
      expect(row.cells.filter((cell) => cell !== null)).toEqual(
        original?.cells.filter((cell, column) => cell !== null && !isOut(column)),
      );
    }
  });

  it("counts the hidden agent juror's draws nowhere on the page, and never as off-roster", () => {
    const blaiseDraws = whole.marginals[BLAISE]?.draws ?? 0;
    expect(blaiseDraws).toBeGreaterThan(0);

    const outDraws = whole.marginals
      .filter((_, column) => isOut(column))
      .reduce((total, marginal) => total + marginal.draws, 0);
    expect(projected.totals.draws).toBe(whole.totals.draws - outDraws);
    expect(projected.totals.agentJurors).toBe(whole.totals.agentJurors - outCount);
    // Off-roster means the court drew someone this dashboard does not follow. A hidden agent
    // juror is followed, so its draws must not turn up here.
    expect(projected.totals.offRoster).toEqual(whole.totals.offRoster);
    // The panel is a fact about the court, not about which columns are shown.
    expect(projected.rows.map((row) => [row.panelSize, row.offRosterDraws])).toEqual(
      whole.rows.map((row) => [row.panelSize, row.offRosterDraws]),
    );
    // And nothing that is not per-column moves.
    expect(projected.totals.timeToAppeal).toEqual(whole.totals.timeToAppeal);
    expect(projected.totals.disputes).toBe(whole.totals.disputes);
  });

  it("leaves every other agent juror's column figures exactly as they were", () => {
    expect(projected.marginals).toEqual(whole.marginals.filter((_, column) => !isOut(column)));
  });

  it("hands back the same model where nobody is hidden", () => {
    const none = buildOver(MATRIX_ROSTER);
    expect(withoutHidden(none)).toBe(none);
  });

  it("leaves the shipped matrix with exactly the matrix roster", () => {
    expect(withoutHidden(buildOver(ROSTER)).agentJurors).toEqual(MATRIX_ROSTER);
  });
});
