/**
 * Data extraction and persistence shared by the background worker, the
 * statistics content script and the popup. No rendering, so it also runs in
 * service workers, where the `DOMParser` steps return nothing.
 *
 * Storage keys per server:
 *   history_{origin}  — ordered array of snapshot objects (the graph source)
 *   latest_{origin}   — the most recent merged snapshot
 *   lastFetchStatus_{origin} — diagnostic: { timestamp, ok, reason }
 */

/**
 * Parse a "human-friendly" number string (e.g. "1.2k", "3M", "12,345")
 * into a plain integer.  Returns null when the input is empty or unparsable.
 */
function cleanSmartNum(str) {
	if (typeof str === "number") return Number.isFinite(str) ? str : null;
	if (!str) return null;

	str = str
		.toString()
		.replace(/<[^>]*>/g, "")
		.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
		.replace(/\u2212/g, "-")
		.trim()
		.toLowerCase();

	// Only a complete numeric token may use a shorthand suffix.
	const shorthand = str.match(/^([+-]?\d+(?:[.,]\d+)?)\s*([km])$/);
	if (shorthand) {
		return Math.round(Number(shorthand[1].replace(",", ".")) *
			(shorthand[2] === "k" ? 1_000 : 1_000_000));
	}

	// Thousands-separator detection: "1.234" with exactly 3 digits after "."
	if (/\.\d{3}\b/.test(str)) str = str.replace(/\./g, "");

	const digits = str.replace(/[\s,.'’]/g, "");
	return /^[+-]?\d+$/.test(digits) ? Number(digits) : null;
}

/**
 * Format an elapsed-time duration (ms) into a compact human label.
 *   >= 1 day  -> "Xd Yh"
 *   >= 1 hour -> "Yh Zm"
 *   else      -> "Zm"   (floored, never negative)
 */
function formatDuration(ms) {
	if (!(ms > 0)) return "0m";
	const totalMin = Math.floor(ms / 60000);
	const days = Math.floor(totalMin / 1440);
	const hours = Math.floor((totalMin % 1440) / 60);
	const mins = totalMin % 60;
	if (days > 0) return `${days}d ${hours}h`;
	if (hours > 0) return `${hours}h ${mins}m`;
	return `${mins}m`;
}

/** Accumulate observed gains from a resetting counter, skipping missing samples.
 * A decrease starts a new period. Unobserved gains cannot be recovered.
 * Callers supply chronological samples; never use this for ranks or strength.
 */
function counterTotals(samples, readValue) {
	let previous = null;
	let total = 0;
	return samples.map((sample) => {
		const value = readValue(sample);
		if (!Number.isFinite(value) || value < 0) return null;
		total += previous == null || value < previous ? value : value - previous;
		previous = value;
		return total;
	});
}

function top10Value(snapshot, label) {
	const item = snapshot?.top10?.find((entry) => entry.label === label);
	return item ? cleanSmartNum(item.val) : null;
}

/**
 * True while the user plays another account as its sitter. Every game page embeds
 * `"ownPlayer":{"name":…,"tribeId":…,"isSitter":false,…}` for its village list.
 *
 * @param {string} html - Full page HTML.
 */
function isSitterPage(html) {
	return /"ownPlayer":\{(?:[^{}"]|"(?:[^"\\]|\\.)*")*?"isSitter":true/.test(html);
}

function isTravianOrigin(value) {
	try {
		const url = new URL(value);
		return url.origin === value && /^https?:$/.test(url.protocol) &&
			/\.travian\.(com|org|net|us|de)$/.test(url.hostname) &&
			!url.hostname.startsWith("forum.") && !url.hostname.startsWith("lobby.");
	} catch { return false; }
}

/* HTML → data extractors
   ═══════════════════════════════════════════════════════════════════════ */

/**
 * Extract data embedded in Travian's React hydration payload (`viewData:{…}`).
 * Works without DOMParser — uses raw string scanning + JSON.parse.
 *
 * @param {string} html - Full page HTML.
 * @returns {Object|null} Extracted fields, or null on failure.
 */
function extractReactData(html) {
	try {
		const marker = "viewData:";
		const startIdx = html.indexOf(marker);
		if (startIdx === -1) return null;

		// Walk forward to the opening brace
		let cursor = startIdx + marker.length;
		while (cursor < html.length && html[cursor] !== "{") cursor++;

		// Brace-match to find the full JSON object
		let depth = 0;
		let inString = false;
		let escaped = false;
		let jsonEnd = -1;
		const jsonStart = cursor;
		for (let i = cursor; i < html.length; i++) {
			if (inString) {
				if (escaped) escaped = false;
				else if (html[i] === "\\") escaped = true;
				else if (html[i] === '"') inString = false;
				continue;
			}
			if (html[i] === '"') { inString = true; continue; }
			if (html[i] === "{") depth++;
			else if (html[i] === "}") depth--;
			if (depth === 0) {
				jsonEnd = i + 1;
				break;
			}
		}
		if (jsonEnd === -1) return null;

		const data = JSON.parse(html.substring(jsonStart, jsonEnd));
		const res = {};

		// Server start (world-progress timeline, seconds)
		const startEntry = data.serverProgression?.timeLine?.worldProgress?.find?.(
			(entry) => entry?.id === "start",
		);
		const startSec = Number(startEntry?.rawData?.time);
		if (startSec > 0) res.serverStart = startSec * 1000;

		res.rankPop = data.populationRank?.serverRank?.at?.(-1)?.rank;

		const rr = data.resourceRank;
		if (rr) {
			res.rankProd = rr.rankDaily?.server;
			res.rankProdSoFar = rr.rank?.server;
			const p = rr.production?.perDay;
			if (p) {
				res.pointsProd = (p.r1 || 0) + (p.r2 || 0) + (p.r3 || 0) + (p.r4 || 0);
				res.valProd = Math.round(res.pointsProd / 24);
			}
			res.valProdSoFar = rr.positive?.sum;
			res.valBounty = rr.positive?.raid;
		}

		const cp = data.culturePointsRank?.rank;
		res.rankCp = cp?.perDay?.serverRank;
		res.cpProd = cp?.perDay?.cpProduction;
		res.rankCpSoFar = cp?.soFar?.serverRank;
		res.valCpSoFar = cp?.soFar?.cpProduction;

		// Active accounts (players with ≥1 village) — the denominator for percentile
		// rank coloring. `villageStrength.totalPlayers` excludes deleted / abandoned /
		// never-built avatars. Falls back to lifetime avatars created if it's missing.
		res.totalPlayers =
			data.villageStrength?.totalPlayers ??
			data.culturePointsRank?.totalPlayers ??
			data.serverProgression?.timeLine?.activatedPlayers;

		const vs = data.villageStrength;
		if (vs) {
			res.rankDef = vs.defenceRanks?.server;
			if (vs.defenceStrength) {
				res.pointsDef = Math.ceil(vs.defenceStrength.reduce((sum, v) => sum + (v.strength || 0), 0));
			}

			let strongest = null;
			for (const village of vs.offenceStrength ?? []) {
				if (village.strength > (strongest?.strength ?? -1)) strongest = village;
			}
			if (strongest) res.pointsOff = Math.ceil(strongest.strength);
			// Offensive rank: prefer the rank from the strongest village
			res.rankOff = (vs.villages?.[strongest?.villageId]?.offenceRanks ?? vs.offenceRanks)?.server;
		}

		// Every field is numeric; drop anything else so page text is never
		// stored and later rendered as popup markup.
		for (const [key, value] of Object.entries(res)) {
			const num = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
			if (typeof num === "number" && Number.isFinite(num)) res[key] = num;
			else delete res[key];
		}
		return res;
	} catch {
		return null;
	}
}

/** The player's own row in a ranking table. */
function ownRow(table) {
	return table.querySelector("tr.own") || table.querySelector("tr.hl");
}

/** The points value of a ranking row. */
function rowValue(row) {
	return cleanSmartNum(row.querySelector(".val.lc")?.innerText || row.querySelector(".val")?.innerText);
}

/** Weekly Top 10 tables in stored order; `idx` is the position on the page. */
const WEEKLY_TABLES = [
	{ idx: 0, label: "PvP of the week", rankKey: "rankPvp" },
	{ idx: 2, label: "Defenders of the week", rankKey: "rankDefTop" },
	{ idx: 1, label: "PvE of the week", rankKey: "rankPve", valKey: "valPve" },
	{ idx: 3, label: "Robbers of the week", rankKey: "rankRob", valKey: "valRob" },
];

/**
 * Read the player's weekly rankings from the Top 10 page's tables. The page
 * has four of them, sometimes after one extra leading table.
 *
 * @returns {Object} { top10: [...], rankPvp, rankPve, … }
 */
function readTop10(tables) {
	const res = { top10: [] };
	if (tables.length !== 4 && tables.length !== 5) return res;
	for (const { idx, label, rankKey, valKey } of WEEKLY_TABLES) {
		const own = ownRow(tables[tables.length - 4 + idx]);
		const rank = cleanSmartNum(own?.querySelector(".ra")?.innerText);
		if (!rank) continue;
		const val = rowValue(own);
		res.top10.push({ label, rank, val });
		res[rankKey] = rank;
		if (valKey) res[valKey] = val;
	}
	return res;
}

/**
 * DOM-based extraction from the statistics pages; `weekly` reads the Top 10
 * tables, `overview` allows the population fallback of the overview page.
 */
function parseStatsRobust(html, weekly = false, overview = false) {
	const res = { top10: [] };
	if (typeof DOMParser === "undefined") return res;

	const doc = new DOMParser().parseFromString(html, "text/html");

	const valueOf = (selector) => cleanSmartNum(doc.querySelector(selector)?.innerText);
	res.rankPop = valueOf(".rankDisplay.Population");
	res.rankProd = valueOf(".rankDisplay.Production");
	res.rankCp = valueOf(".rankDisplay.CPperDay");
	res.rankOff = valueOf(".rankDisplay.Offensive");
	res.rankDef = valueOf(".rankDisplay.Defensive");
	res.cpProd = valueOf(".cpProduction");

	// Strength values follow an inline icon.
	const icons = Array.from(doc.querySelectorAll(".inlineIcon i"));
	const iconValue = (...patterns) => {
		const icon = patterns.map((pattern) => icons.find((i) => i.className.includes(pattern))).find(Boolean);
		return cleanSmartNum(icon?.nextElementSibling?.innerText);
	};
	res.pointsDef = iconValue("defence_medium", "def_medium");
	res.pointsOff = iconValue("offence_medium", "off_medium");

	// Population from the overview table
	const tables = doc.querySelectorAll("table");
	for (const table of tables) {
		const own = ownRow(table);
		const popCell = own?.querySelector(".pop");
		if (popCell) {
			res.valPop = cleanSmartNum(popCell.innerText);
			res.rankPop = cleanSmartNum(own.querySelector(".ra")?.innerText) || res.rankPop;
			break;
		}
	}

	// Fallback: first table might have val in a different column
	if (overview && res.valPop == null && tables.length === 1) {
		const own = ownRow(tables[0]);
		if (own) res.valPop = rowValue(own);
	}

	if (weekly) Object.assign(res, readTop10(tables));
	return res;
}

/** Fetch the /statistics/player/top10 page and extract weekly rankings. */
async function fetchTop10(serverOrigin) {
	try {
		const res = await fetch(`${serverOrigin}/statistics/player/top10`, { credentials: "include" });
		if (res.ok) return parseStatsRobust(await res.text(), true);
	} catch {}
	return { top10: [] };
}

/**
 * Parse a Travian message-list date label into a ms timestamp.
 * Handles "today, 17:09", "yesterday, 17:09" and "dd.mm.yy(yy), 17:09".
 */
function parseTravianDate(text) {
	if (!text) return null;
	const timeM = text.match(/(\d{1,2}):(\d{2})/);
	if (!timeM) return null;
	const [, h, min] = timeM.map(Number);
	if (h > 23 || min > 59) return null;

	const lower = text.toLowerCase();
	const d = new Date();
	d.setHours(h, min, 0, 0);
	if (lower.includes("today")) return d.getTime();
	if (lower.includes("yesterday")) {
		d.setDate(d.getDate() - 1);
		return d.getTime();
	}

	const dateM = text.match(/(\d{1,2})[./](\d{1,2})[./](\d{2,4})/);
	if (!dateM) return null;
	let [, dd, mm, yy] = dateM.map(Number);
	if (yy < 100) yy += 2000;
	const date = new Date(yy, mm - 1, dd, h, min, 0, 0);
	return date.getFullYear() === yy && date.getMonth() === mm - 1 && date.getDate() === dd
		? date.getTime() : null;
}

const PROTECTION_DAYS = { 1: [5, 3], 2: [3, 3], 3: [3, 3], 5: [2, 2], 10: [1, 1] };

/** Infer a new start only when the optional extension cannot explain the timer. */
function inferProtectionStart(serverOrigin, observed, cachedStart, serverStart) {
	const speed = new URL(serverOrigin).hostname.match(/\.x(\d+)\./)?.[1];
	const durations = PROTECTION_DAYS[speed];
	const countdown = observed?.countdown?.match(/^(\d+):([0-5]\d):([0-5]\d)$/);
	if (!durations || !countdown || observed.origin !== serverOrigin) return null;

	const [, hours, minutes, seconds] = countdown.map(Number);
	const remaining = ((hours * 60 + minutes) * 60 + seconds) * 1000;
	const day = 86400000;
	const [baseDays, extensionDays] = durations;
	const base = baseDays * day;
	if (remaining <= 0 || remaining > base) return null;

	const start = observed.now + remaining - base;
	const extendedStart = start - extensionDays * day;
	const tolerance = 120000; // Inbox timestamps are rounded to the minute.
	if (start < (serverStart ?? 0) - tolerance || start <= (cachedStart ?? 0) + tolerance) return null;
	const earliestStart = Math.max(serverStart ?? 0, cachedStart ?? 0);
	return extendedStart < earliestStart - tolerance ? start : null;
}

/**
 * Fallback playtime anchor: the received-time of the first system message in
 * the inbox ("TG Support" / "Travian"). Returns null when the inbox
 * can't be fetched/parsed (logged out, message deleted).
 */
async function fetchGameStart(serverOrigin, api) {
	const key = `gameStart_${serverOrigin}`;
	const stored = await api.storage.local.get([key]);
	if (stored[key] != null) return stored[key];

	try {
		const loadPage = async (page) => {
			const url = `${serverOrigin}/messages/inbox${page > 1 ? `?page=${page}` : ""}`;
			const res = await fetch(url, { credentials: "include" });
			if (!res.ok) return null;
			const text = await res.text();
			if (text.includes('name="login"') || isSitterPage(text)) return null;
			return new DOMParser().parseFromString(text, "text/html");
		};

		let doc = await loadPage(1);
		if (!doc) return null;

		// Oldest messages sit on the LAST inbox page.
		let lastPage = 1;
		for (const a of doc.querySelectorAll('a[href*="/messages/inbox"]')) {
			const m = (a.getAttribute("href") || "").match(/[?&]page=(\d+)/);
			if (m) lastPage = Math.max(lastPage, parseInt(m[1], 10));
		}
		if (lastPage > 1) {
			// Human-like pause before "clicking" through to the last page
			await new Promise((r) => setTimeout(r, 400 + Math.random() * 700));
			doc = await loadPage(lastPage);
			if (!doc) return null; // Never cache a newer page as the account start.
		}

		// Oldest system message = last support row (fallback: match sender name).
		const rows = Array.from(doc.querySelectorAll("table.index tr.support"));
		const row = rows.at(-1) ?? Array.from(doc.querySelectorAll("table.index tr"))
			.findLast((tr) => /travian|tg support/i.test(tr.querySelector("td.send")?.textContent));

		const ts = parseTravianDate(row?.querySelector("td.dat")?.textContent);
		if (ts != null) await api.storage.local.set({ [key]: ts });
		return ts;
	} catch {
		return null;
	}
}

/** Minimum milliseconds between two distinct history entries. */
const DEDUP_WINDOW_MS = 10 * 60 * 1000;
/** Hard cap on the number of data-points stored per server. */
const MAX_HISTORY_LEN = 2000;

/**
 * Append (or update) a snapshot in the history array.
 * If the latest entry is within `DEDUP_WINDOW_MS`, it is overwritten instead
 * of creating a new entry (prevents rapid-click duplicates).
 *
 * @returns {Promise<Array>} Updated history array.
 */
async function saveToHistory(current, api, storageKey) {
	return navigator.locks.request("rank-tracker-storage", () => saveSnapshot(current, api, storageKey));
}

async function saveSnapshot(current, api, storageKey) {
	const latest = current;
	const latestKey = storageKey.replace(/^history_/, "latest_");
	// Background workers cannot parse weekly tables. Do not record carried
	// weekly values as fresh observations at the new general-stat timestamp.
	if (current.weeklyTimestamp != null && current.weeklyTimestamp !== current.timestamp) {
		current = { ...current };
		delete current.top10;
		for (const key of WEEKLY_KEYS) delete current[key];
	}
	// Population is read only from page markup, which background workers can't
	// parse either; keep a carried value out of history (latest still shows it).
	if (current.valPop != null && current.popTimestamp !== current.timestamp) {
		current = { ...current };
		delete current.valPop;
	}

	// Derive the never-trimmed playtime anchor key from `history_{origin}`,
	// and read it alongside the history in a single storage round-trip.
	const firstSeenKey = `firstSeen_${storageKey.slice("history_".length)}`;
	const res = await api.storage.local.get([storageKey, firstSeenKey, latestKey]);
	const hist = res[storageKey] || [];
	// A slower request must not overwrite a newer completed observation.
	if (res[latestKey]?.timestamp > latest.timestamp) return hist;
	// A general-only fetch can start before a popup publishes fresh weekly data.
	// Preserve that newer weekly observation rather than restoring its old cache.
	if (res[latestKey]?.weeklyTimestamp > (latest.weeklyTimestamp ?? 0)) {
		latest.top10 = res[latestKey].top10;
		latest.weeklyTimestamp = res[latestKey].weeklyTimestamp;
		for (const key of WEEKLY_KEYS) {
			delete latest[key];
			if (res[latestKey][key] != null) latest[key] = res[latestKey][key];
		}
	}

	const last = hist.at(-1);
	const beforeLast = hist.at(-2);
	// Keep the last observation of the old period, even within the dedup window.
	const decreased = (before, after) => Number.isFinite(before) && Number.isFinite(after) && after < before;
	const hasReset = (before, after) =>
		["valRob", "valPve", "valBounty"].some((key) => decreased(before?.[key], after[key])) ||
		(after.top10 || []).some((item) => decreased(top10Value(before, item.label), cleanSmartNum(item.val)));
	// Also retain the first post-reset sample: replacing it with a larger value
	// could hide the drop entirely when the new counter catches up quickly.
	const counterReset = hasReset(last, current) ||
		(beforeLast && hasReset(beforeLast, last));
	const weeklyBoundary = !!last?.top10?.length !== !!current.top10?.length ||
		(beforeLast && !!beforeLast.top10?.length !== !!last.top10?.length);
	if (last && Date.now() - last.timestamp < DEDUP_WINDOW_MS && !counterReset && !weeklyBoundary) {
		// Overwrite the recent entry, keeping a population it observed.
		hist[hist.length - 1] = current.valPop == null && last.valPop != null
			? { ...current, valPop: last.valPop } : current;
	} else {
		hist.push(current);
	}

	while (hist.length > MAX_HISTORY_LEN) hist.shift();

	// Playtime anchor: snapshot the start time ONCE into the never-trimmed key.
	if (res[firstSeenKey] == null) {
		await api.storage.local.set({ [firstSeenKey]: hist[0].timestamp });
	}

	await api.storage.local.set({ [storageKey]: hist, [latestKey]: latest });
	return hist;
}

/** Flat fields read from the weekly Top 10 page. */
const WEEKLY_KEYS = [
	"rankPvp",
	"rankPve",
	"valPve",
	"rankDefTop",
	"rankRob",
	"valRob",
];

/** Replace a snapshot's weekly fields with fresh Top 10 data; no data keeps the old ones. */
function setWeekly(target, source) {
	if (!source.top10.length) return;
	target.top10 = source.top10;
	target.weeklyTimestamp = target.timestamp;
	for (const key of WEEKLY_KEYS) {
		delete target[key];
		if (source[key] != null) target[key] = source[key];
	}
}

/**
 * HTML → merged-snapshot pipeline: the previous snapshot from storage, then
 * the page's React data, then its markup, then the weekly Top 10 page.
 *
 * @param {string}  html         - A statistics page's HTML.
 * @param {string}  storageKey   - History storage key.
 * @param {boolean} [returnOnly=false] - If true, skip persistence and top-10 fetch.
 * @param {boolean} [weekly=false] - Whether `html` is the Top 10 page.
 * @returns {Promise<Object>} The merged snapshot.
 */
async function processHtmlData(
	html,
	api,
	serverOrigin,
	storageKey,
	returnOnly = false,
	weekly = false,
) {
	// A sitter sees the other account's statistics: record nothing.
	if (isSitterPage(html)) throw new Error("sitter");
	const latestKey = `latest_${serverOrigin}`;

	// Load previous state as the merge baseline
	const storageRes = await api.storage.local.get([storageKey, latestKey]);
	const history = storageRes[storageKey] || [];
	const lastData = storageRes[latestKey] || history.at(-1) || { top10: [] };

	const merged = {
		...lastData, timestamp: Date.now(),
		weeklyTimestamp: lastData.weeklyTimestamp ?? lastData.timestamp ?? null,
	};

	const { serverStart, ...fields } = extractReactData(html) || {};
	Object.assign(merged, fields);
	if (serverStart) {
		const serverStartKey = `serverStart_${serverOrigin}`;
		const stored = await api.storage.local.get(serverStartKey);
		if (stored[serverStartKey] !== serverStart)
			await api.storage.local.set({ [serverStartKey]: serverStart });
	}

	const domFields = [
		"rankPop",
		"rankProd",
		"rankCp",
		"cpProd",
		"rankDef",
		"rankOff",
		"pointsDef",
		"pointsOff",
		"valPop",
	];
	const scannedData = parseStatsRobust(html, weekly);
	if (!serverStart && !Object.keys(fields).length &&
		!domFields.some((key) => Number.isFinite(scannedData[key])) && !scannedData.top10.length) {
		throw new Error("No statistics found in the page");
	}
	// Only fill gaps — don't overwrite values already set by React data
	for (const k of domFields) {
		if (fields[k] == null && scannedData[k] != null) merged[k] = scannedData[k];
	}
	if (scannedData.valPop != null) merged.popTimestamp = merged.timestamp;

	setWeekly(merged, scannedData);

	if (returnOnly) return merged;

	if (!scannedData.top10.length) setWeekly(merged, await fetchTop10(serverOrigin));

	const newHistory = await saveToHistory(merged, api, storageKey);
	const saved = (await api.storage.local.get(latestKey))[latestKey] || merged;

	if (typeof renderUI === "function") renderUI(saved, newHistory);
	return saved;
}

/**
 * Prod / Hour as the production rank counts it: gross field production per
 * hour (statistics production per day / 24), before crop upkeep. Older
 * snapshots may hold the net production page total in valProd, so pointsProd
 * wins when present.
 */
function grossProdOf(snapshot) {
	if (Number.isFinite(snapshot?.pointsProd) && snapshot.pointsProd > 0) return Math.round(snapshot.pointsProd / 24);
	return Number.isFinite(snapshot?.valProd) ? snapshot.valProd : null;
}

/**
 * Collect everything for one server: general statistics, the player overview
 * (population) and the weekly Top 10.
 *
 * @param {string}  storageKey   - History storage key.
 * @param {boolean} [options.saveToHistory=true] - Whether to add a history point.
 * @returns {Promise<{data: Object|null, status: "ok"|"logged_out"|"sitter"|"fetch_error"}>}
 */
async function fetchAllEndpoints(serverOrigin, api, storageKey, options = {}) {
	if (!isTravianOrigin(serverOrigin)) return { data: null, status: "fetch_error" };
	const { saveToHistory: shouldSave = true } = options;
	const latestKey = `latest_${serverOrigin}`;
	const statusKey = `lastFetchStatus_${serverOrigin}`;

	const setStatus = async (ok, reason) => {
		await api.storage.local.set({ [statusKey]: { timestamp: Date.now(), ok, reason } });
	};

	try {
		const genRes = await fetch(`${serverOrigin}/statistics/general`, { credentials: "include" });
		if (!genRes.ok) {
			await setStatus(false, `HTTP ${genRes.status}`);
			return { data: null, status: "fetch_error" };
		}

		const genText = await genRes.text();
		if (genText.includes('name="login"')) {
			await setStatus(false, "logged_out");
			return { data: null, status: "logged_out" };
		}
		if (isSitterPage(genText)) {
			await setStatus(false, "sitter");
			return { data: null, status: "sitter" };
		}

		let mergedData = await processHtmlData(genText, api, serverOrigin, storageKey, true);

		try {
			const ovRes = await fetch(`${serverOrigin}/statistics/player/overview`, { credentials: "include" });
			if (ovRes.ok) {
				const ovData = parseStatsRobust(await ovRes.text(), false, true);
				if (ovData.valPop) {
					mergedData.valPop = ovData.valPop;
					mergedData.popTimestamp = mergedData.timestamp;
				}
				if (ovData.rankPop) mergedData.rankPop = ovData.rankPop;
			}
		} catch (_) {
			/* non-critical */
		}

		setWeekly(mergedData, await fetchTop10(serverOrigin));

		if (shouldSave) {
			await saveToHistory(mergedData, api, storageKey);
			mergedData = (await api.storage.local.get(latestKey))[latestKey] || mergedData;
		} else {
			await api.storage.local.set({ [latestKey]: mergedData });
		}
		await setStatus(true, "ok");

		return { data: mergedData, status: "ok" };
	} catch (e) {
		await setStatus(false, e.message);
		return { data: null, status: "fetch_error" };
	}
}

/**
 * Percentile thresholds (from best to worst). `maxPct` is the upper bound of
 * the tier as a fraction of `totalPlayers`. Anything beyond the last entry
 * falls into Iron.
 */
const RANK_TIERS = [
	{ name: "immortal", maxPct: 0.0045, color: "#a50512" }, // top 0.45% (~83 on an 18k world)
	{ name: "ascended", maxPct: 0.009, color: "#e668a5" }, // top 0.9% (~166)
	{ name: "diamond", maxPct: 0.03, color: "hsl(250, 71%, 66%)" }, // top 3%
	{ name: "emerald", maxPct: 0.06, color: "#13b958" }, // top 6%
	{ name: "platinum", maxPct: 0.09, color: "#7ac3e0" }, // top 9%
	{ name: "gold", maxPct: 0.14, color: "#ffb020" }, // top 14%
	{ name: "silver", maxPct: 0.20, color: "#acacac" }, // top 20%
	{ name: "bronze", maxPct: 0.30, color: "#cd7f32" }, // top 30%
	{ name: "iron", maxPct: 1.0, color: "#ffffff" }, // bottom 70%
];

/**
 * Rank tier plus the rank's share of the player pool (`pct`, null when unknown).
 *
 * @returns {{color: string, tier: string, isTop10: boolean, pct: number|null}}
 */
function getRankTier(rank, totalPlayers) {
	if (!Number.isFinite(rank) || rank <= 0 || !Number.isFinite(totalPlayers) || totalPlayers <= 0) {
		return { color: "#dddddd", tier: "unknown", isTop10: false, pct: null };
	}
	const pct = rank / totalPlayers;
	const { name, color } = RANK_TIERS.find((tier) => pct <= tier.maxPct) ?? RANK_TIERS.at(-1);
	return { color, tier: name, isTop10: rank <= 10, pct };
}
