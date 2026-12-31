// Page scripts, registered by power.js while the extension is on. Same fields as
// chrome.scripting.registerContentScripts; order within `js` matters.

Power.run([
	{
		matches: ["*://*.travian.com/*", "*://*.travian.org/*", "*://*.travian.net/*", "*://*.travian.us/*", "*://*.travian.de/*"],
		js: ["server-activity.js"],
		runAt: "document_end",
	},
	{
		matches: [
			"*://*.travian.com/statistics/*",
			"*://*.travian.org/statistics/*",
			"*://*.travian.net/statistics/*",
			"*://*.travian.us/statistics/*",
			"*://*.travian.de/statistics/*",
		],
		js: ["utils.js", "stats-collector.js"],
		runAt: "document_end",
	},
]);
