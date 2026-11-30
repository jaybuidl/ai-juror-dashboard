import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ACTIVE_ROSTER,
  agentJurorPathOf,
  ROSTER,
  resolvableEnsNameOf,
  stackLabelOf,
} from "../roster/agent-jurors";
import { renderAt, resolvingRoster, unresolvedRoster } from "../test/court";

/**
 * The agent-juror index.
 *
 * Ticket 02's promise — that all six are named, with their stacks and avatars, and that a
 * fallback to the checked-in roster is said out loud — moved here from the landing page when
 * ticket 15 gave the nav's agent-juror destination somewhere to go. These are its tests,
 * carried across so that promise is still pinned somewhere.
 */

describe("the agent-juror index", () => {
  it("shows every agent juror by nickname, including the one never drawn", () => {
    renderAt("/agent-jurors");

    for (const agentJuror of ROSTER) {
      expect(screen.getByText(agentJuror.nickname)).toBeInTheDocument();
    }
    expect(screen.getByText("Baskerville")).toBeInTheDocument();
  });

  it("keeps a retired agent juror on the list, marked, and counts it apart", () => {
    renderAt("/agent-jurors");

    const retired = ROSTER.length - ACTIVE_ROSTER.length;
    expect(retired).toBeGreaterThan(0);
    expect(
      screen.getByText(
        new RegExp(
          `^${ACTIVE_ROSTER.length} agent jurors, each voting from its own account, and ${retired} retired`,
        ),
      ),
    ).toBeInTheDocument();

    const card = screen.getByRole("link", { name: "0x518f" }).closest("li");
    if (card === null) throw new Error("Every agent juror has a card");
    expect(card).toHaveTextContent("· Retired");
    for (const agentJuror of ACTIVE_ROSTER) {
      const active = screen.getByRole("link", { name: agentJuror.nickname }).closest("li");
      expect(active, agentJuror.nickname).not.toHaveTextContent("Retired");
    }
  });

  it("takes a visitor from a nickname to that agent juror's own view", () => {
    // The click the ticket is written around, and the route it lands on is keyed on the roster
    // nickname rather than the one ENS resolves, because a URL built from what is on screen
    // would be a URL an operator can change from a wallet.
    renderAt("/agent-jurors");

    for (const agentJuror of ROSTER) {
      expect(
        screen.getByRole("link", { name: agentJuror.nickname }),
        agentJuror.nickname,
      ).toHaveAttribute("href", agentJurorPathOf(agentJuror));
    }
  });

  it("shows each agent juror's stack", () => {
    renderAt("/agent-jurors");

    // Two agent jurors can share a stack, so the assertion is that each label is present —
    // not that it is unique.
    for (const agentJuror of ROSTER) {
      expect(screen.getAllByText(stackLabelOf(agentJuror)).length).toBeGreaterThan(0);
    }
  });

  it("shows an avatar per agent juror when ENS resolved", () => {
    renderAt("/agent-jurors");

    // Decorative: the nickname beside it is the accessible name, so an empty alt is
    // correct and screen readers are not told the same thing twice.
    const avatars = screen.getAllByRole("presentation");

    // One per agent juror with a registered subname: one without has no avatar to resolve, and draws its
    // initials whether ENS answered or not.
    expect(avatars).toHaveLength(
      ROSTER.filter((agentJuror) => resolvableEnsNameOf(agentJuror) !== null).length,
    );
    expect(avatars[0]).toHaveAttribute("src", expect.stringContaining("euc.li"));
  });

  it("falls back to roster nicknames and says so when ENS cannot be reached", () => {
    renderAt("/agent-jurors", { roster: unresolvedRoster });

    expect(screen.getAllByText(/ENS could not be reached/i).length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("presentation")).toHaveLength(0);
    for (const agentJuror of ROSTER) {
      expect(screen.getByText(agentJuror.nickname)).toBeInTheDocument();
    }
  });

  it("does not caveat ENS when ENS worked", () => {
    renderAt("/agent-jurors");

    expect(screen.queryByText(/ENS could not be reached/i)).not.toBeInTheDocument();
  });

  it("says outright that no figure anywhere depends on ENS", () => {
    // The sentence the panel exists for. A reader who meets any caveat at all on a dashboard of
    // measurements will assume the measurements are affected unless told they are not, and this
    // is the one failure on this dashboard where they genuinely are not.
    renderAt("/agent-jurors", { roster: unresolvedRoster });

    expect(
      screen.getByText(/no measurement on this dashboard depends on ens/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/degraded, not broken/i)).toBeInTheDocument();
  });

  it("marks the fallback on the elements it reached, not only in a panel above them", () => {
    // The other half of the criterion: the panel says ENS is down once, and these say which
    // names and which portraits are the consequence — on a card a reader is looking at directly.
    renderAt("/agent-jurors", { roster: unresolvedRoster });

    expect(screen.getAllByText(/from roster/i)).toHaveLength(ROSTER.length);

    // The separator has to be *in the text*, not a gap between two boxes. Ticket 26 put a flex
    // row through here for the stack mark and briefly made it the latter, which reads identically
    // on screen and copies as "OpenClaw· From roster". A caveat a reader cannot paste is a caveat
    // that does not travel.
    for (const marker of screen.getAllByText(/from roster/i)) {
      expect(marker.parentElement).toHaveTextContent(/\w · From roster$/);
    }
  });

  it("does not mark a card whose name came from ENS", () => {
    renderAt("/agent-jurors");

    expect(screen.queryByText(/from roster/i)).not.toBeInTheDocument();
  });

  it("does not announce a failure while the ENS lookup is still out", () => {
    // `isResolvedFromEns` is false in both states. Keyed on that alone, every cold load
    // asserts that ENS failed for as long as mainnet takes to answer, then retracts it —
    // and a caveat that comes and goes teaches a reader to ignore caveats.
    renderAt("/agent-jurors", { roster: resolvingRoster });

    expect(screen.queryByText(/ENS could not be reached/i)).not.toBeInTheDocument();
    // Both channels, since ticket 13 added the second: a panel that stays quiet while the
    // per-card marks appear would be the same premature claim in a smaller typeface.
    expect(screen.queryByText(/degraded, not broken/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/from roster/i)).not.toBeInTheDocument();
    // The six are still there throughout: the roster is the value, not the fallback.
    for (const agentJuror of ROSTER) {
      expect(screen.getByText(agentJuror.nickname)).toBeInTheDocument();
    }
  });

  it("stamps no read, because the roster is not one", () => {
    renderAt("/agent-jurors");

    expect(screen.queryByText(/^Read (dispute \d+|\d+ disputes)/)).not.toBeInTheDocument();
  });
});
