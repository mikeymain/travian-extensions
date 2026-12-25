// Last time this server was played. background.js deletes the data of servers
// unused for SERVER_IDLE_DAYS. Storage only; stamped at most once per 12 hours.
(() => {
	const GAME_HOST = /^(?:ts\d+|[^.]+\.x\d+)\.(?:[^.]+\.)*travian\.[a-z.]+$/i;
	const STAMP_INTERVAL_MS = 12 * 60 * 60 * 1000;
	try {
		if (!GAME_HOST.test(location.hostname)) return;
		const key = `lastActive_${location.origin}`;
		const store = (globalThis.browser ?? chrome).storage.local;
		store.get(key).then((data) => {
			const last = Number(data?.[key]) || 0;
			if (!(Date.now() - last < STAMP_INTERVAL_MS)) return store.set({ [key]: Date.now() });
		}).catch(() => {});
	} catch (_) {
		// storage unavailable: skip the stamp
	}
})();
