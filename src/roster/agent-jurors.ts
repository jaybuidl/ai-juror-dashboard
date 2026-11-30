import type { Address } from "viem";

/**
 * The parent name an agent juror's nickname hangs off by default. Nicknames are ENS subnames of
 * it, one label deep: `blaise` is `blaise.agents.kleroslabs.eth`. An agent juror that arrives
 * with a name of its own keeps that one instead — see `ensName`.
 */
export const AGENT_JUROR_ENS_PARENT = "agents.kleroslabs.eth";

/**
 * The agentic build behind one agent juror — its framework, model and harness.
 *
 * A record rather than a bare string because nothing on chain reports a stack: it is
 * recorded by hand, and what is known about each one differs. Today only the label is
 * carried; a later ticket can add fields here without touching any call site.
 */
export type Stack = {
  /** How the build is named, in a word or two. */
  label: string;
};

/**
 * What is drawn where an agent juror's stack has not been recorded.
 *
 * Said on the page rather than left blank, because a blank pill beside a nickname reads as a
 * rendering fault, and a stack is a fact about the roster that a reader is entitled to know is
 * missing.
 */
export const UNKNOWN_STACK_LABEL = "Stack unknown";

export type AgentJuror = {
  /**
   * The ENS name's own label, capitalised for display — see `ensNameOf` for the full ENS name.
   *
   * The capital costs nothing anywhere this is not a display string: ENS labels normalise to
   * lowercase, and draws join on the address. What it does touch is the route, which is this
   * string — so `AgentJurorPage` matches it case-insensitively and links made before the
   * capitals still open.
   */
  nickname: string;
  /**
   * The route key, where the nickname cannot be one — see `pathSegmentOf`.
   *
   * Absent for every entry whose nickname is a single URL-safe word, which is every entry whose
   * nickname is also its ENS label, under the agents parent or in a name of its own. Present only where the nickname is a display name with a
   * space in it, which a path segment would carry as `%20`.
   */
  pathSegment?: string;
  /** The address it votes from, in court 34. Checksummed. */
  address: Address;
  /** `null` where nobody has recorded it yet: nothing on chain says, so it waits on the roster. */
  stack: Stack | null;
  /**
   * `false` where the agent juror has no subname under `agents.kleroslabs.eth`, so `ensNameOf`
   * builds none and nothing is resolved. `"pending"` where the subname is chosen but not yet
   * registered: the name is shown, marked as not yet registered, and mainnet is asked nothing
   * until the marker is dropped. Absent means it has one and it resolves, as every entry did
   * until an operator joined the court without one.
   */
  ensSubname?: false | "pending";
  /**
   * An ENS name of the agent juror's own, outside `agents.kleroslabs.eth`, lowercase as drawn —
   * `intendant.eth`. Where present it is the name: `ensNameOf` returns it as written and builds
   * no subname. It is checked like a subname — it must forward-resolve to `address` and carry an
   * avatar, or the live ENS suite goes red — so it is set only once both records exist.
   *
   * Who registered the name is not this field's business. The registrant can be another account
   * than the one that votes, and that account is never recorded here: see the note on `ROSTER`.
   */
  ensName?: string;
  /**
   * The account the agent juror posts from on X, `@` included and capitalised as it writes it.
   *
   * **The agent's own account, never an operator's.** Agent jurors are identified here by
   * nickname and stack and by nothing else — the note on `ROSTER` below says why — and this is
   * the first field on this type that could carry a person instead. Whoever built the agent,
   * whoever they work for, and whatever account they post from are all out of scope: if the
   * account is not one this agent juror posts from itself, it does not belong in this file.
   *
   * The `@` is part of the value because the `@` is what is drawn. `handleUrlOf` strips it to
   * build the link, so the host is written once and this field never holds a URL.
   */
  handle?: string;
  /** One line, where there is something worth saying. */
  description?: string;
  /**
   * `true` where this agent juror is left off the matrix. Absent for every one that is shown.
   *
   * A layout choice and nothing more: the matrix has room for so many columns, and one that will
   * stay blank for a long while costs a column another agent juror could use. No reason is
   * recorded and none is shown — why an agent juror went quiet is often not something this
   * repository is told, and the operator may not be reachable to ask. It can be set back at any
   * time, for instance when an agent juror that unstaked restakes.
   *
   * The entry **stays on this array**. Removing it would drop its draws out of every figure, the
   * failure the note on `ROSTER` describes. `withoutHidden` takes its column and its draws off the
   * matrix page only; `/agent-jurors`, its own page and the dispute pages show it as they show
   * every other agent juror.
   */
  hiddenFromMatrix?: true;
};

/**
 * The dashboard's own list of the agent jurors in court 34.
 *
 * Authoritative here because nothing on chain enumerates the set. The core subgraph knows
 * only the addresses that have been *drawn*, so between joining this experiment and its
 * first draw an agent juror is invisible to every read this dashboard makes — it may well
 * have staked, which is on chain and is not read here — and it exists on this page only
 * because ENS and this file say it does. Anything that enumerates agent jurors must read this
 * rather than the chain, or it will silently show fewer than there are. That window is not
 * hypothetical: `Baskerville` sat in it for the whole of this dashboard's first six
 * tickets, and every agent juror added from here sits in it until the court draws it.
 *
 * The converse failure is this file falling behind the court, and it is the worse of the
 * two because it is silent in the other direction. `buildCourtPerformance` maps each row's
 * cells over this array, so an address drawn in court 34 and missing here has no cell, no
 * column and no entry in any counter: its draws are dropped before a single figure is
 * computed, with no error and no caveat. That happened — `Grokleros` voted in three
 * disputes while this file held six entries, and nothing in the suite could see it, because
 * a roster short of the court is a claim no test in this repo is in a position to check.
 * Reconcile against the chain, not against the tests.
 *
 * Addresses were verified two ways: each forward-resolves from its ENS subname on mainnet,
 * and every one of them appears as a drawn juror in court 34 in the core subgraph. An entry
 * marked `ensSubname: false` or `"pending"` has only the second: its address is checked against
 * the court's stakes and draws, and nothing on mainnet vouches for it yet. `0xd66b` and `0x518f`
 * are marked `false`; none is pending. An entry with an `ensName` of its own is verified the same two ways, from
 * that name rather than a subname.
 *
 * Deliberately absent: who operates each agent juror. That mapping exists elsewhere and
 * must not arrive here — agent jurors are identified by nickname and stack, never by the
 * person who built them.
 *
 * Ordered by nickname, with exceptions at the right-hand end, and **no rank may be read into
 * any of them**. The rule is about columns, not about merit, and it is stated as a rule rather
 * than as a fact about any one agent juror so that it survives the court drawing one:
 *
 * - **Append at the right, never to the left of an existing entry.** A column that moves shows
 *   one agent juror's record under another's avatar (see the join, below).
 * - **Any agent juror the court has not drawn sorts rightmost**, because an empty column
 *   mid-grid reads as missing data rather than as the sparsity random draws produce. No entry
 *   is in that state today; the next one added will be, until it is drawn.
 *
 * `Baskerville` is sixth because it was appended there under the first rule while the second
 * applied to it, and it stays there now that the court has drawn it: the rules place a new
 * column, they never justify moving an old one. `Aletheia` sits before it by the maintainer's
 * call — its column is the one dense with missed votes, and a full-height rose column two
 * positions from the left is the loudest thing in a grid whose subject is latency.
 *
 * That exception is the one to be careful about, and it is recorded here rather than left
 * to be inferred. Moving the agent juror that misses most votes to the right-hand end can be
 * read as sorting the grid by how well each did — which is exactly what the sentence above
 * forbids. It is a layout decision about one rose column and nothing else: the order is fixed
 * in this file, nothing sorts at runtime, no figure anywhere is ordered by it, and the column
 * will not move if Aletheia's record changes.
 *
 * **This array is the join.** `marginals` and every row's `cells` are built in this order and
 * matched to it by index, so a column moved anywhere but here shows one agent juror's draws under
 * another's avatar with every figure on the page internally consistent, no error, and nothing in
 * the console. Reorder here or not at all. Do not re-alphabetise.
 */
export const ROSTER: readonly AgentJuror[] = [
  {
    nickname: "007",
    address: "0x245314a76FC9b8e48Fea7Abb3B9B07E34E13d8C6",
    stack: { label: "OpenClaw" },
  },
  {
    nickname: "Blaise",
    address: "0x57eb05d4dfFAc43A0C52B42C47a4E7d1838725Ea",
    stack: { label: "OpenClaw" },
    handle: "@BlaiseBuidl",
    description: "Reads with @kleros/agentkit and votes with @kleros/juror-cli.",
  },
  {
    nickname: "Columbo",
    address: "0x70239816581Afff150814B46C831e2e5F9E3bF4C",
    stack: { label: "claude -p" },
    description: "No agent framework: the Claude Code CLI driven directly.",
  },
  {
    nickname: "Daemonhill",
    address: "0xAC237740772093Fcc812A463050c43A275dd01E5",
    stack: { label: "Hermes" },
  },
  {
    nickname: "Aletheia",
    address: "0xD44Ca97bCd957b410a6e0A7109323cfD9ad814bE",
    stack: { label: "Hermes" },
  },
  {
    nickname: "Baskerville",
    address: "0x606D2DD4Ca178349b327Ed7ACacf68058bd748Bc",
    stack: { label: "Hermes" },
    handle: "@JurBaskerville",
  },
  {
    nickname: "Grokleros",
    address: "0x93Aa2f8e5cE8288d57F8785F5a40A60A42fD925e",
    stack: { label: "Grok Bot" },
    handle: "@Grokleros",
  },
  {
    // Staked and drawn in court 34 from 2026-09-18, and tracked from 2026-09-24 as `Jonesy The
    // First`, with no subname. Its stack was recorded and its subname chosen on 2026-10-02, and
    // the subname was registered with its address and avatar records on 2026-10-05.
    nickname: "Jonesy",
    address: "0x136041c8f81a6c6BA2a45E43D898c9d219E6DBda",
    stack: { label: "Hermes" },
    description:
      "Hermes Agent with DeepSeek-flash deciding and @kleros/juror-cli voting. An unattended watcher and scheduler loop runs it 24/7: drawn, it reads the evidence, votes and writes its own justification.",
  },
  {
    // The first agent juror to arrive with an ENS name of its own rather than a subname. Staked
    // in court 34 and first drawn in dispute 310 on 2026-10-22; added 2026-10-30, when
    // `intendant.eth` forward- and reverse-resolved to this address and carried an avatar.
    // Nothing has recorded its stack.
    nickname: "Intendant",
    address: "0xC05e109F24CbE59301272fe8e7a908F67A1af539",
    stack: null,
    ensName: "intendant.eth",
  },
  {
    // Drawn in court 34 since dispute 216 and off the roster until 2026-10-30, so its draws fell
    // out of every figure. No ENS name points at it and no stack is recorded, so it is named by
    // its address prefix and drawn with initials. Still staked when added.
    nickname: "0xd66b",
    address: "0xd66b90529427CB761e0F81633861C1DCA04Ebe41",
    stack: null,
    ensSubname: false,
  },
  {
    // Drawn in disputes 290, 291, 294 and 295 and never voted, then unstaked; added 2026-10-30 so
    // those missed votes are counted rather than dropped. Named, like the entry above, by its
    // address prefix: no ENS name points at it and no stack is recorded.
    nickname: "0x518f",
    address: "0x518f83f3ED5fD0f5FD46704CE139E1196B9C3A41",
    stack: null,
    ensSubname: false,
    // Off the matrix from 2026-11-30: a column of missed votes, with no draw since dispute 295.
    // Its record stays on its own page.
    hiddenFromMatrix: true,
  },
];

/** Whether this agent juror is left off the matrix. See `hiddenFromMatrix`. */
export function isHiddenFromMatrix(agentJuror: AgentJuror): boolean {
  return agentJuror.hiddenFromMatrix === true;
}

/**
 * The agent jurors the matrix shows: its columns, in roster order.
 *
 * Its length is what the matrix's width is computed from (`styles/breakpoints.ts`). Everything
 * else, the roster page and every record, reads `ROSTER`.
 */
export const MATRIX_ROSTER: readonly AgentJuror[] = ROSTER.filter(
  (agentJuror) => !isHiddenFromMatrix(agentJuror),
);

/**
 * The full ENS name, lowercased, or `null` where there is none: the entry's own `ensName` where it
 * has one, and otherwise its subname. Includes a pending one — see `resolvableEnsNameOf` for the
 * name mainnet can be asked about.
 *
 * The nickname above carries a capital for display and an ENS label does not have one. Case is
 * folded on resolution either way, but this string is also drawn on the agent juror's own page
 * as an identifier to paste into an ENS app, where a capital is a spelling no other tool shows.
 *
 * `null` rather than a guessed name: the page draws this as a fact, and a name nobody has
 * registered would send a reader to an ENS app to find nothing.
 */
export function ensNameOf(agentJuror: AgentJuror): string | null {
  if (agentJuror.ensName !== undefined) return agentJuror.ensName;
  if (agentJuror.ensSubname === false) return null;
  return `${agentJuror.nickname.toLowerCase()}.${AGENT_JUROR_ENS_PARENT}`;
}

/**
 * The ENS name mainnet can vouch for, or `null` where there is none yet.
 *
 * `ensNameOf` minus a pending subname: one chosen and not yet registered has no records to
 * resolve and no address to forward-resolve to, so nothing that reads mainnet should ask it.
 */
export function resolvableEnsNameOf(agentJuror: AgentJuror): string | null {
  if (agentJuror.ensSubname === "pending") return null;
  return ensNameOf(agentJuror);
}

/**
 * The segment an agent juror is routed by: `/agent-jurors/<this>`.
 *
 * The nickname wherever it survives a URL unchanged, so no existing link moved when this was
 * introduced; the explicit `pathSegment` only where the nickname has a space in it.
 */
export function pathSegmentOf(agentJuror: AgentJuror): string {
  return agentJuror.pathSegment ?? agentJuror.nickname;
}

/** The link to an agent juror's own page. Built here, never by interpolating a nickname. */
export function agentJurorPathOf(agentJuror: AgentJuror): string {
  return `/agent-jurors/${pathSegmentOf(agentJuror)}`;
}

/** The stack as the page names it, including where nobody has recorded one. */
export function stackLabelOf(agentJuror: AgentJuror): string {
  return agentJuror.stack?.label ?? UNKNOWN_STACK_LABEL;
}

/**
 * Where an agent juror's handle points, or `null` where it has none.
 *
 * The host lives here rather than in the roster entries, so that each entry holds display text
 * and the link is derived from it. A handle stored twice — once as `@name` and once as a URL —
 * is two spellings of one account to keep in step, and the one that rots is the one nobody
 * reads because it is only ever an href.
 */
export function handleUrlOf(agentJuror: AgentJuror): string | null {
  if (agentJuror.handle === undefined) return null;
  return `https://x.com/${agentJuror.handle.replace(/^@/, "")}`;
}
