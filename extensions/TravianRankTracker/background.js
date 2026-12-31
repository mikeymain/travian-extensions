if (typeof importScripts === "function") importScripts("power.js", "content-scripts.js", "utils.js");

// Minimal service worker — alarm-based fetching removed (v5.1).
// Stats are now collected passively by stats-collector.js content script
// when the user visits statistics pages.

// Raid income is no longer sent to TravAlarm (5.1.19): drop its cached summaries.
chrome.runtime.onInstalled.addListener(async () => {
	const all = await chrome.storage.local.get(null);
	const stale = Object.keys(all).filter((k) => k.startsWith("raidIncome_"));
	if (stale.length) await chrome.storage.local.remove(stale);
});

// Data of servers not used for SERVER_IDLE_DAYS is deleted. A server is its
// origin; server-activity.js stamps lastActive_<origin> on use. A server with
// data but no stamp yet gets one now, so existing data has the full idle period.
const SERVER_IDLE_DAYS = 7;
const SERVER_FAMILIES = ["history", "latest", "baseline", "firstSeen", "gameStart", "serverStart", "lastFetchStatus"];
const SERVER_KEY = new RegExp(`^(?:${SERVER_FAMILIES.join("|")}|lastActive)_(https?://[^/]+)$`);
const STAMP_KEY = /^lastActive_https?:\/\/[^/]+$/;
const PRUNE_ALARM = "server-prune";
const PRUNE_PERIOD_MINUTES = 720;

/**
 * @param {object} all Everything in storage.
 * @param {number} now
 * @returns {{remove: string[], set: object}}
 */
function staleServerPlan(all, now) {
	const origins = new Set();
	for (const key of Object.keys(all)) {
		const origin = key.match(SERVER_KEY)?.[1];
		if (origin) origins.add(origin);
	}
	const registry = Array.isArray(all.serverUrls) ? all.serverUrls.filter((o) => typeof o === "string") : [];
	for (const origin of registry) origins.add(origin);

	const remove = [];
	const set = {};
	const stale = new Set();
	for (const origin of origins) {
		const last = Number(all[`lastActive_${origin}`]);
		if (!Number.isFinite(last) || last <= 0) set[`lastActive_${origin}`] = now;
		else if (now - last > SERVER_IDLE_DAYS * 86400000) {
			stale.add(origin);
			for (const family of [...SERVER_FAMILIES, "lastActive"]) remove.push(`${family}_${origin}`);
		}
	}
	if (stale.size) {
		const remaining = registry.filter((o) => !stale.has(o));
		if (remaining.length !== registry.length) set.serverUrls = remaining;
		if (stale.has(all.serverUrl)) {
			if (remaining.length) set.serverUrl = remaining[0];
			else remove.push("serverUrl");
		}
	}
	return { remove, set };
}

async function pruneStaleServers() {
	try {
		if (!(await Power.isOn())) return; // servers are not stamped while off
		const all = await chrome.storage.local.get(null);
		let plan = staleServerPlan(all, Date.now());
		if ("serverUrls" in plan.set || "serverUrl" in plan.set || plan.remove.includes("serverUrl")) {
			// Shared keys: plan again from their current values right before writing.
			const fresh = await chrome.storage.local.get(["serverUrls", "serverUrl"]);
			const current = { ...all };
			for (const key of ["serverUrls", "serverUrl"]) {
				if (key in fresh) current[key] = fresh[key];
				else delete current[key];
			}
			plan = staleServerPlan(current, Date.now());
		}
		if (Object.keys(plan.set).length) await chrome.storage.local.set(plan.set);
		if (plan.remove.length) await chrome.storage.local.remove(plan.remove);
	} catch (e) {
		console.warn("[RankTracker] Could not prune old server data", e);
	}
}

// After an install or update every known server gets a fresh stamp, so nothing is deleted for SERVER_IDLE_DAYS.
async function extendServerStamps() {
	try {
		const now = Date.now();
		const set = {};
		for (const key of Object.keys(await chrome.storage.local.get(null))) if (STAMP_KEY.test(key)) set[key] = now;
		if (Object.keys(set).length) await chrome.storage.local.set(set);
	} catch (e) {
		console.warn("[RankTracker] Could not refresh server stamps", e);
	}
}

async function ensurePruneAlarm() {
	try {
		if (!(await chrome.alarms.get(PRUNE_ALARM))) chrome.alarms.create(PRUNE_ALARM, { periodInMinutes: PRUNE_PERIOD_MINUTES });
	} catch (e) {
		console.warn("[RankTracker] Could not create prune alarm", e);
	}
}

chrome.runtime.onStartup?.addListener(() => {
	ensurePruneAlarm();
	pruneStaleServers();
});
chrome.runtime.onInstalled.addListener(async () => {
	await ensurePruneAlarm();
	await extendServerStamps();
	await pruneStaleServers();
});
Power.onChange((on) => {
	if (on) extendServerStamps();
});
chrome.alarms?.onAlarm?.addListener((alarm) => {
	if (alarm.name === PRUNE_ALARM) pruneStaleServers();
});
