/** power-switch.js — The on/off switch in the popup. The same file is in every extension. */
(async () => {
	const api = globalThis.browser ?? chrome;
	const input = document.getElementById("power-switch");
	const refresh = document.getElementById("power-refresh");
	const gameTabs = () => api.tabs.query({ url: api.runtime.getManifest().host_permissions });

	input.addEventListener("change", async () => {
		try {
			await Power.set(input.checked);
			// Open tabs keep the scripts they loaded with until they are refreshed.
			refresh.hidden = !(await gameTabs()).length;
		} catch (error) {
			input.checked = await Power.isOn();
			console.error("Could not switch the extension", error);
		}
	});
	refresh.addEventListener("click", async () => {
		refresh.hidden = true;
		for (const tab of await gameTabs()) api.tabs.reload(tab.id);
	});
	input.checked = await Power.isOn();
})();
