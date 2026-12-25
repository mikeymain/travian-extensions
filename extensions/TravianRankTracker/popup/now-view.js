/**
 * "Now" view: the average-rank hero and the metrics table (weekly Top 10 and
 * general rows) with change columns for 1h, 3h, 1d and 7d.
 * `renderUI` stays a global function declaration: utils.js `processHtmlData`
 * calls it after an on-page scrape.
 */

/** Ranks that feed the average: every General rank plus weekly PvE and Robbers. */
const NOW_GEN_RANK_KEYS = ["rankPop", "rankProd", "rankProdSoFar", "rankCp", "rankCpSoFar", "rankOff", "rankDef", "rankPve", "rankRob"];

/** Weekly rank keys and their Top 10 labels, for snapshots without the flat key. */
const NOW_WEEKLY_RANK_LABELS = { rankPve: "PvE of the week", rankRob: "Robbers of the week" };

/**
 * Short display names for the weekly Top 10 labels stored in history. The keys
 * are data identifiers and stay English; the values are translated at render.
 */
const NOW_WEEKLY_NAMES = {
	"PvP of the week": "Attackers",
	"Defenders of the week": "Defenders",
	"PvE of the week": "PVE",
	"Robbers of the week": "Robbers",
};

/** Change columns: label and window length in hours. */
const NOW_WINDOWS = [
	{ tag: "1h", hours: 1 },
	{ tag: "3h", hours: 3 },
	{ tag: "1d", hours: 24 },
	{ tag: "7d", hours: 168 },
];
const NOW_TABLE_COLUMNS = 7;

/** Average rank shown by the previous renderUI call in this popup session. */
let lastHeroRank = null;

/** Resources credited per animal killed in the PvE weekly counter. */
const NOW_RES_PER_ANIMAL = 160;

/** localStorage key holding the expanded breakdown rows. */
const NOW_EXPANDED_KEY = "rankTracker.expandedRows";

/** Read the expanded breakdown keys; storage may be unavailable. */
function readExpanded() {
	try {
		const list = JSON.parse(localStorage.getItem(NOW_EXPANDED_KEY) || "[]");
		return new Set(Array.isArray(list) ? list.filter((k) => typeof k === "string") : []);
	} catch {
		return new Set();
	}
}

/** Persist the expanded breakdown keys. */
function writeExpanded(set) {
	try {
		localStorage.setItem(NOW_EXPANDED_KEY, JSON.stringify([...set]));
	} catch {
		// Storage unavailable: state lasts for this popup only.
	}
}

/**
 * Read the expanded keys and migrate the retired PvE breakdown: its Animals
 * row now sits under Robbers, so a saved open PvE row opens Robbers.
 */
function readExpandedMigrated() {
	const set = readExpanded();
	if (set.delete("PvE of the week")) {
		set.add("Robbers of the week");
		writeExpanded(set);
	}
	return set;
}

/** Breakdown rows expanded by the user, kept across re-renders. */
const expandedRows = readExpandedMigrated();

/** Difference of two values, or null when either is missing. */
function subtractOrNull(a, b) {
	return Number.isFinite(a) && Number.isFinite(b) ? a - b : null;
}

/** PvE resources in a snapshot: animals killed × 160. */
function pveResourcesOf(snapshot) {
	const kills = top10Value(snapshot, "PvE of the week");
	return Number.isFinite(kills) ? kills * NOW_RES_PER_ANIMAL : null;
}

/** Breakdown of the Robbers row. Each part reads its value from any snapshot so deltas work per part. */
const NOW_ROBBERS_PARTS = [
	{ name: "Raiding", read: (s) => subtractOrNull(top10Value(s, "Robbers of the week"), pveResourcesOf(s)) },
	{ name: "Animals", read: pveResourcesOf },
];

/** Prepared history ending in the latest snapshot. */
function prepareWithLatest(history, data) {
	return prepareHistory([...history.filter((p) => p.timestamp !== data.timestamp), data]);
}

/**
 * Raid income per hour at a snapshot's time: bounty gained in the trailing
 * 1h of saved history. Reset-safe via the unwrapped totals.
 *
 * @returns {(snapshot: Object) => number|null}
 */
function raidRateReader(history, data, valueKey = "valBountyTotal") {
	return preparedRaidRateReader(prepareWithLatest(history, data), valueKey);
}

function preparedRaidRateReader(points, valueKey) {
	const samples = samplesOf(points, valueKey);
	return (snapshot) => Number.isFinite(snapshot?.timestamp)
		? rollingWindowGain(samples, [snapshot.timestamp], HOUR_MS)[0] : null;
}

/**
 * Average bounty gained per hour over the exact trailing 1h, 3h, 1d and 7d.
 * Uses the reset-unwrapped bounty total, so daily resets do not go negative.
 * A window older than the saved history averages over the history it has.
 *
 * @returns {Array<number|null>}
 */
function bountyRatesPerHour(history, data) {
	const samples = samplesOf(prepareWithLatest(history, data), "valBountyTotal");
	const endTime = data.timestamp;
	const end = cumulativeAt(samples, endTime);
	return NOW_WINDOWS.map((column) => {
		if (end == null) return null;
		const startTime = Math.max(endTime - column.hours * HOUR_MS, samples[0].timestamp);
		const hours = (endTime - startTime) / HOUR_MS;
		if (hours <= 0) return null;
		return Math.round(Math.max(0, end - cumulativeAt(samples, startTime)) / hours);
	});
}

const NO_DELTA = { cls: "d--none", text: "—", title: "" };

/** Delta cell for an hourly rate: "1,234/h". */
function describeRate(rate) {
	if (rate == null) return NO_DELTA;
	return { cls: rate > 0 ? "d--up" : "d--flat", text: `${fmtCompact(rate)}/h`, title: `${fmtNum(rate)}/h` };
}

/** Production per hour plus raid income per hour; production alone without raid data. */
function incomeOf(snapshot, raidRate) {
	const prod = grossProdOf(snapshot);
	return prod == null ? null : prod + (raidRate(snapshot) ?? 0);
}

/** Collapsible hourly income rows, including raiding without animal rewards. */
function incomeParts(raidRate, raidingRate) {
	return [
		{ name: "Fields + raiding", read: (s) => incomeOf(s, raidRate) },
		{ name: "Raids", read: raidRate },
		{ name: "Raids (no animals)", read: raidingRate },
	];
}

/**
 * Describe a change (current minus earlier) for one table cell.
 * Ranks improve when they decrease; values improve when they increase.
 *
 * @param {number|null} diff - Difference, or null when no reference exists.
 */
function describeDelta(diff, isRank) {
	if (!Number.isFinite(diff)) return NO_DELTA;
	if (diff === 0) return { cls: "d--flat", text: "=", title: "0" };
	const improved = isRank ? diff < 0 : diff > 0;
	const plus = diff > 0 ? "+" : "";
	return {
		cls: improved ? "d--up" : "d--down",
		text: isRank ? `${improved ? "▲" : "▼"}${Math.abs(diff).toLocaleString()}` : plus + fmtCompact(diff),
		title: plus + fmtNum(diff),
	};
}

/** Build a delta span; `base` is "d-rank" or "d-val". */
function deltaSpan(base, delta) {
	const span = h("span", `${base} ${delta.cls}`, delta.text);
	if (delta.title) span.title = delta.title;
	return span;
}

/** One rank used by the average, or null when missing. */
function avgRankOf(obj, key) {
	const label = NOW_WEEKLY_RANK_LABELS[key];
	const rank = obj[key] ?? (label && obj.top10?.find((entry) => entry.label === label)?.rank);
	return Number.isFinite(rank) && rank > 0 ? rank : null;
}

/**
 * Change in average rank between two snapshots, over only the ranks both
 * hold: background snapshots drop weekly ranks, which would skew the change.
 */
function avgRankChange(now, ref) {
	if (!ref) return null;
	const shared = NOW_GEN_RANK_KEYS.filter((k) => avgRankOf(now, k) != null && avgRankOf(ref, k) != null);
	return subtractOrNull(calcAvgRank(now, shared), calcAvgRank(ref, shared));
}

/** Average of the ranks in NOW_GEN_RANK_KEYS (or the given keys), or null. */
function calcAvgRank(obj, keys = NOW_GEN_RANK_KEYS) {
	const vals = keys.map((k) => avgRankOf(obj, k)).filter((r) => r != null);
	return vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

/** Build the group header row for a tbody. */
function groupRow(name, title = "") {
	const tr = h("tr", "group-row");
	const th = h("th");
	th.colSpan = NOW_TABLE_COLUMNS;
	th.scope = "colgroup";
	th.append(h("span", "group-name", name));
	tr.append(th);
	if (title) tr.title = title;
	return tr;
}

/** Build a table row: name, rank cell, value cell and one cell per change column. */
function tableRow(className, name, rankTd, value, deltas) {
	const tr = h("tr", className);
	const th = h("th", "metric");
	th.scope = "row";
	th.append(h("span", "metric-name", t(name)));
	const valueTd = h("td", "value");
	valueTd.append(h("span", "value-main", value));
	tr.append(th, rankTd, valueTd);
	for (const spans of deltas) {
		const td = h("td", "delta");
		td.append(...spans);
		tr.append(td);
	}
	return tr;
}

/**
 * Build one metric row.
 *
 * @param {string} spec.main - Main value text.
 * @param {Array<{rank: object, val: object|null}>} spec.cells - Four delta cells.
 */
function metricRow({ name, rank, totalPlayers, main, cells }) {
	const hasRank = Number.isFinite(rank) && rank > 0;
	const badge = h("span", "rank-badge", hasRank ? `#${rank.toLocaleString()}` : "—");
	if (hasRank) applyTier(badge, getRankTier(rank, totalPlayers));
	const rankTd = h("td", "rank");
	rankTd.append(badge);
	return tableRow("row", name, rankTd, main, cells.map((cell) =>
		[deltaSpan("d-rank", cell.rank), ...(cell.val ? [deltaSpan("d-val", cell.val)] : [])]));
}

/**
 * Switch the metrics table to dense rows when its rows overflow the panel,
 * so expanded breakdowns do not push the last rows out of view.
 */
function fitMetricsTable() {
	const table = document.getElementById("metrics-table");
	const wrap = table?.parentElement;
	if (!wrap) return;
	table.classList.remove("is-dense");
	if (wrap.scrollHeight > wrap.clientHeight) table.classList.add("is-dense");
}

/**
 * Make a metric row collapsible over its breakdown rows.
 *
 * @param {string} key - Breakdown key, stored when expanded.
 * @returns {Array<HTMLTableRowElement>} Parent followed by its parts.
 */
function collapsible(parent, key, parts) {
	if (parts.length === 0) return [parent];
	const nameEl = parent.querySelector(".metric-name");
	const button = h("button", "metric-toggle");
	button.type = "button";
	button.append(h("span", "metric-caret"), h("span", "", nameEl.textContent));
	nameEl.replaceChildren(button);
	parent.classList.add("row--parent");

	const setOpen = (open) => {
		button.setAttribute("aria-expanded", String(open));
		for (const part of parts) part.hidden = !open;
		fitMetricsTable();
	};
	setOpen(expandedRows.has(key));
	// The whole row toggles; button clicks (mouse or keyboard) bubble here.
	parent.addEventListener("click", () => {
		const open = !expandedRows.delete(key);
		if (open) expandedRows.add(key);
		writeExpanded(expandedRows);
		setOpen(open);
	});
	return [parent, ...parts];
}

/** A single message row spanning the table. */
function stateRow(kind, message) {
	const tr = h("tr", "state-row");
	const td = h("td");
	td.colSpan = NOW_TABLE_COLUMNS;
	const p = h("p", "state-msg", message);
	p.dataset.kind = kind;
	td.append(p);
	tr.append(td);
	return tr;
}

/**
 * Render '#rank' as split-flap characters. Characters that changed since the
 * previous render flip, unless reduced motion is requested.
 */
function renderHeroRank(container, avg) {
	const text = `#${avg.toLocaleString()}`;
	const prevText = lastHeroRank == null ? "" : `#${lastHeroRank.toLocaleString()}`;
	const animate = prevText && !reducedMotion();
	const flaps = [...text].map((ch, i) => {
		const flap = h("span", "flap", ch);
		flap.style.setProperty("--i", String(i));
		// Compare right-aligned so units digits line up with units digits.
		if (animate && prevText[prevText.length - (text.length - i)] !== ch) {
			flap.classList.add("is-flipping");
			flap.addEventListener("animationend", () => flap.classList.remove("is-flipping"), { once: true });
		}
		return flap;
	});
	container.replaceChildren(...flaps);
	lastHeroRank = avg;
}

/** Empty the hero and mark it as having no average. */
function clearHero() {
	document.getElementById("hero").dataset.empty = "true";
	for (const id of ["hero-rank", "hero-tier", "hero-pct", "hero-deltas"]) {
		document.getElementById(id).replaceChildren();
	}
}

/** Render the hero: average rank, tier, percentile and change chips. */
function renderHero(data, refs) {
	const hero = document.getElementById("hero");
	if (!hero) return;
	const avg = calcAvgRank(data);
	if (avg == null) {
		clearHero();
		return;
	}
	delete hero.dataset.empty;
	renderHeroRank(document.getElementById("hero-rank"), avg);

	const tier = getRankTier(avg, data.totalPlayers);
	const tierEl = document.getElementById("hero-tier");
	tierEl.textContent = tier.isTop10 ? t("Top 10") : tier.tier === "unknown" ? "" : tierLabel(tier.tier);
	applyTier(tierEl, tier);
	const pct = tier.pct * 100;
	document.getElementById("hero-pct").textContent =
		tier.pct == null ? "" : t("Top {pct}%", { pct: pct.toFixed(pct < 10 ? 2 : 1) });

	document.getElementById("hero-deltas").replaceChildren(...refs.map((ref, i) => {
		const chip = h("span", "chip");
		chip.append(h("span", "chip-tag", NOW_WINDOWS[i].tag), deltaSpan("d-rank", describeDelta(avgRankChange(data, ref), true)));
		return chip;
	}));
}

/**
 * Reference point for one change column. While history does not yet reach
 * back to a 1d or 7d target (early server), use the oldest saved point so the
 * column shows the full change recorded so far.
 */
function nowRefPoint(history, hours) {
	const targetTime = Date.now() - hours * HOUR_MS;
	const point = getHistoryPoint(history, targetTime);
	if (point || hours < 24 || !history.length) return point;
	const oldest = history.reduce((a, b) => (b.timestamp < a.timestamp ? b : a));
	return oldest.timestamp > targetTime ? oldest : null;
}

/**
 * Render the "Now" view with live stats and change comparisons.
 *
 * @param {object} data - Latest snapshot.
 * @param {Array<object>} history - Saved history points.
 */
function renderUI(data, history) {
	const weeklyHistory = history.filter((point) => point.top10?.length);
	const generalRefs = NOW_WINDOWS.map(({ hours }) => nowRefPoint(history, hours));
	const weeklyRefs = NOW_WINDOWS.map(({ hours }) => nowRefPoint(weeklyHistory, hours));

	/** Weekly counters reset: sum observed gains between the two points. */
	const weeklyGain = (start, readVal) => {
		if (!(start.timestamp <= data.timestamp)) return null;
		const samples = [start, ...history
			.filter((point) => point.timestamp > start.timestamp && point.timestamp < data.timestamp)
			.sort((a, b) => a.timestamp - b.timestamp), data];
		const totals = counterTotals(samples, readVal);
		return subtractOrNull(totals.at(-1), totals[0]);
	};

	/** Four cells of rank/value deltas for one metric. */
	const deltaCells = (currRank, currVal, readRank, readVal, isTop10) =>
		(isTop10 ? weeklyRefs : generalRefs).map((snapshot) => {
			const oldRank = readRank(snapshot);
			const rank = describeDelta(currRank == null || oldRank == null ? null : currRank - oldRank, true);
			if (currVal == null) return { rank, val: null };

			const oldVal = readVal(snapshot);
			const diff = oldVal == null ? null : isTop10 ? weeklyGain(snapshot, readVal) : currVal - oldVal;
			return { rank, val: describeDelta(diff, false) };
		});

	renderHero(data, generalRefs);
	renderWeekly(data, deltaCells);
	renderGeneral(data, deltaCells, history);
	fitMetricsTable();

	const playersEl = document.getElementById("players");
	if (playersEl) playersEl.textContent = data.totalPlayers != null ? t("Total players: {count}", { count: data.totalPlayers.toLocaleString() }) : "";
}

/** Weekly Top 10 rows. */
function renderWeekly(data, deltaCells) {
	const items = data.top10 || [];
	const title = data.weeklyTimestamp ? t("Weekly data observed: {date}", { date: new Date(data.weeklyTimestamp).toLocaleString("en-GB") }) : "";
	const rows = [groupRow(t("Weekly"), title)];

	if (items.length === 0) rows.push(stateRow("empty", t("No weekly data yet.")));
	for (const { label, rank, val } of items) {
		const valClean = cleanSmartNum(val);
		const parent = metricRow({
			name: NOW_WEEKLY_NAMES[label] || label,
			rank,
			totalPlayers: data.totalPlayers,
			main: Number.isFinite(valClean) ? fmtNum(valClean) : (val || "0"),
			cells: deltaCells(
				rank,
				valClean,
				(s) => s?.top10?.find((entry) => entry.label === label)?.rank,
				(s) => top10Value(s, label),
				true,
			),
		});
		const parts = label === "Robbers of the week" ? NOW_ROBBERS_PARTS : [];
		rows.push(...collapsible(parent, label, breakdownRows(data, parts, deltaCells, true)));
	}
	document.getElementById("weekly-body").replaceChildren(...rows);
}

/** Breakdown rows (no rank, value deltas only); parts without a current value are skipped. */
function breakdownRows(data, parts, deltaCells, isTop10) {
	return parts
		.map((part) => ({ ...part, value: part.read(data) }))
		.filter(({ value }) => value != null)
		.map(({ name, read, value, cells }) => {
			const vals = cells ? cells() : deltaCells(null, value, () => null, read, isTop10).map((cell) => cell.val);
			return tableRow("row row--part", name, h("td", "rank"), fmtNum(value), vals.map((val) => [deltaSpan("d-rank", val)]));
		});
}

/** General ranking rows. */
function renderGeneral(data, deltaCells, history) {
	const rows = [groupRow(t("General"))];
	const add = (name, keyRank, keyVal, parts = [], readVal = (s) => s?.[keyVal]) => {
		const rank = data[keyRank];
		const points = readVal(data);
		const parent = metricRow({
			name,
			rank,
			totalPlayers: data.totalPlayers,
			main: points != null ? fmtNum(points) : "—",
			cells: deltaCells(rank, points, (s) => s?.[keyRank], readVal, false),
		});
		rows.push(...collapsible(parent, keyRank, breakdownRows(data, parts, deltaCells, false)));
	};

	const raidRate = raidRateReader(history, data);
	const raidingRate = raidRateReader(history, data, "valRobExcludingPveTotal");
	add("Population", "rankPop", "valPop");
	add("Prod / Hour", "rankProd", "valProd", incomeParts(raidRate, raidingRate), grossProdOf);
	add("Prod so Far", "rankProdSoFar", "valProdSoFar", [
		{ name: "Fields", read: (s) => subtractOrNull(s?.valProdSoFar, s?.valBounty) },
		{ name: "Bounty", read: (s) => s?.valBounty, cells: () => bountyRatesPerHour(history, data).map(describeRate) },
	]);
	add("CP / Day", "rankCp", "cpProd");
	add("Total CP", "rankCpSoFar", "valCpSoFar");
	add("Offensive Strength", "rankOff", "pointsOff");
	add("Defensive Strength", "rankDef", "pointsDef");
	document.getElementById("general-body").replaceChildren(...rows);
}

/**
 * Show a loading, empty or error state in the table and clear the hero.
 *
 * @param {"loading"|"empty"|"error"} kind
 */
function renderNowState(kind, message) {
	const weekly = document.getElementById("weekly-body");
	const general = document.getElementById("general-body");
	clearHero();
	if (kind !== "loading") {
		weekly.replaceChildren(stateRow(kind, message));
		general.replaceChildren();
		return;
	}
	const skeletons = (count) => Array.from({ length: count }, () => {
		const tr = h("tr", "row is-skeleton");
		for (let i = 0; i < NOW_TABLE_COLUMNS; i++) {
			const td = h("td");
			td.append(h("span", "skeleton"));
			tr.append(td);
		}
		return tr;
	});
	weekly.replaceChildren(groupRow(t("Weekly")), ...skeletons(4));
	general.replaceChildren(groupRow(t("General")), ...skeletons(7));
}
