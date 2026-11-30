import { isHiddenFromMatrix } from "../roster/agent-jurors";
import type { CourtPerformance } from "./performance";
import { agentJurorMarginalsOf, courtTotalsOf } from "./totals";

/**
 * The matrix page's model: the court's record without the columns of agent jurors left off the
 * matrix (`AgentJuror.hiddenFromMatrix`).
 *
 * The matrix has room for so many columns, and one that stays blank for a long while costs one
 * another agent juror could use. Its figures are recomputed over the columns that remain, rather
 * than counting draws in a column nobody can see: the tiles, the sparsity note and the column
 * headers have to describe one grid. `rewards` is court-wide coverage, not a column figure, and is
 * carried over as it is.
 *
 * **A projection, never a second build.** `buildCourtPerformance` still runs over the whole
 * `ROSTER`, which every other view reads: the agent juror's own page keeps its record, and a
 * dispute page keeps it on the panel it sat on. Building this model over a shorter roster instead
 * would make the hidden agent juror's draws *off-roster* (`MatrixRow.offRosterDraws`), a claim
 * that the court drew someone this dashboard does not follow — which it does. Here they leave the
 * cells and touch no other count: each row's `panelSize` and `offRosterDraws` are facts about the
 * court and stay as they were.
 *
 * The same object back where nobody is hidden, so a memo keyed on it does not churn.
 */
export function withoutHidden(performance: CourtPerformance): CourtPerformance {
  const kept = performance.agentJurors.flatMap((agentJuror, column) =>
    isHiddenFromMatrix(agentJuror) ? [] : [{ agentJuror, column }],
  );
  if (kept.length === performance.agentJurors.length) return performance;

  const agentJurors = kept.map(({ agentJuror }) => agentJuror);
  const rows = performance.rows.map((row) => ({
    ...row,
    cells: kept.map(({ column }) => row.cells[column] ?? null),
  }));

  return {
    ...performance,
    agentJurors,
    rows,
    totals: courtTotalsOf(rows, agentJurors),
    marginals: agentJurorMarginalsOf(rows, agentJurors),
  };
}
