/**
 * power.js — The extension's on/off switch. The same file is in every
 * extension; the background and the popup load it.
 *
 * The page scripts are listed in content-scripts.js instead of the manifest:
 * they are registered while the extension is on, so off adds nothing to pages.
 */
const Power = (() => {
	const api = globalThis.browser ?? chrome;
	const KEY = "power_off";

	const isOn = async () => !(await api.storage.local.get(KEY))?.[KEY];
	const set = (on) => api.storage.local.set({ [KEY]: !on });

	/** Calls `fn(on)` after every switch. */
	function onChange(fn) {
		api.storage.onChanged?.addListener((changes, area) => {
			if (area === "local" && changes[KEY]) fn(!changes[KEY].newValue);
		});
	}

	// Ids carry the version, so an update replaces the scripts of the old one.
	async function sync(scripts, replace) {
		const on = await isOn();
		await api.action.setBadgeText({ text: on ? "" : "OFF" });
		const { version } = api.runtime.getManifest();
		const wanted = on ? scripts.map((script, i) => ({ ...script, id: `${version}-${i}` })) : [];
		const ids = (list) => list.map((script) => script.id).sort().join();
		const current = await api.scripting.getRegisteredContentScripts();
		if (!replace && ids(current) === ids(wanted)) return;
		if (current.length) await api.scripting.unregisterContentScripts();
		if (wanted.length) await api.scripting.registerContentScripts(wanted);
	}

	/** Background only: keeps `scripts` registered while the extension is on. */
	function run(scripts) {
		let last = Promise.resolve();
		const queue = (replace) => {
			last = last
				.then(() => sync(scripts, replace))
				.catch((error) => console.error("Could not switch the page scripts", error));
		};
		onChange(() => queue(false));
		// Reloading an unpacked extension keeps its version but can change the list.
		api.runtime.onInstalled.addListener(() => queue(true));
		// Wakes the background at browser start.
		api.runtime.onStartup.addListener(() => {});
		queue(false);
	}

	return { isOn, set, onChange, run };
})();
