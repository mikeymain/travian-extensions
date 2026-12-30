// Travian Dark Mode popup. The color picker is custom because the native
// <input type=color> dialog can't be themed.

const toggle = document.getElementById("toggleNight");
const artworkToggle = document.getElementById("toggleNightAssets");
const svArea = document.getElementById("svArea");
const svThumb = document.getElementById("svThumb");
const hueArea = document.getElementById("hueArea");
const hueThumb = document.getElementById("hueThumb");
const preview = document.getElementById("preview");
const hexInput = document.getElementById("hexInput");
const favRow = document.getElementById("favRow");
const resetColor = document.getElementById("resetColor");

// Sentinel stored/broadcast to mean "leave the game's native buttons untouched".
// Any hex value instead opts all colored buttons into recoloring.
const DEFAULT_STATE = "default";
// Color shown in the picker while in the default (native) state.
const DEFAULT_SWATCH = "#71d000";

const MAX_FAVS = 12;
// The signature purple, so the strip isn't empty on first run.
const SEED_FAVS = ["#7e31e4"];

// Kept in sync with manifest.content_scripts.matches.
const TRAVIAN_URL_PATTERNS = ["com", "de", "us", "fr", "it", "cz", "pl", "ru", "tr", "ae", "net", "co.uk"].map(
	(tld) => `*://*.travian.${tld}/*`,
);

// Broadcast a message to every open Travian tab so changes apply without a refresh.
// Tabs without the content script yet pick up the stored preference on load.
function broadcast(message) {
	chrome.tabs
		.query({ url: TRAVIAN_URL_PATTERNS })
		.then((tabs) => {
			for (const tab of tabs) chrome.tabs.sendMessage(tab.id, message).catch(() => {});
		})
		.catch((error) => console.error("Travian Dark Mode: could not reach Travian tabs", error));
}

// Persists settings; a failed write is logged instead of becoming an unhandled rejection.
function save(items) {
	chrome.storage.local
		.set(items)
		.catch((error) => console.error("Travian Dark Mode: could not save settings", error));
}

// Live preview while dragging or typing: at most one broadcast per frame.
let previewFrame = 0;
function broadcastPreview() {
	if (previewFrame) return;
	previewFrame = requestAnimationFrame(() => {
		previewFrame = 0;
		broadcast({ buttonColor: currentHex() });
	});
}

const clamp01 = (n) => Math.min(1, Math.max(0, n));

// h: 0–360, s/v: 0–1
function hsvToHex(h, s, v) {
	const c = v * s;
	const hp = (h % 360) / 60;
	const x = c * (1 - Math.abs((hp % 2) - 1));
	const sextants = [
		[c, x, 0],
		[x, c, 0],
		[0, c, x],
		[0, x, c],
		[x, 0, c],
		[c, 0, x],
	];
	const m = v - c;
	const channels = sextants[Math.floor(hp)].map((n) => Math.round((n + m) * 255));
	return `#${channels.map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

// r/g/b: 0–1 → {h:0–360, s:0–1, v:0–1}
function rgbToHsv(r, g, b) {
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const d = max - min;
	let h = 0;
	if (d !== 0) {
		if (max === r) h = ((g - b) / d) % 6;
		else if (max === g) h = (b - r) / d + 2;
		else h = (r - g) / d + 4;
		h = (h * 60 + 360) % 360;
	}
	return { h, s: max === 0 ? 0 : d / max, v: max };
}

// Accepts "#rgb", "#rrggbb" (with or without #); returns [r, g, b] (0–1) or null.
function hexToRgb(hex) {
	let h = String(hex).trim().replace(/^#/, "");
	if (/^[0-9a-f]{3}$/i.test(h)) h = h.replace(/./g, "$&$&");
	if (!/^[0-9a-f]{6}$/i.test(h)) return null;
	return h.match(/../g).map((pair) => parseInt(pair, 16) / 255);
}

let hsv = { h: 0, s: 0, v: 0 };
let favorites = [];

const currentHex = () => hsvToHex(hsv.h, hsv.s, hsv.v);

function renderPicker() {
	svArea.style.backgroundColor = hsvToHex(hsv.h, 1, 1);
	svThumb.style.left = `${hsv.s * 100}%`;
	svThumb.style.top = `${(1 - hsv.v) * 100}%`;
	hueThumb.style.left = `${(hsv.h / 360) * 100}%`;
	const hex = currentHex();
	preview.style.backgroundColor = hex;
	if (document.activeElement !== hexInput) hexInput.value = hex.toUpperCase();
}

// Set picker from a hex string. Preserves the current hue when the color is
// achromatic (black/grey/white) so the hue strip doesn't jump to red.
function setFromHex(hex) {
	const rgb = hexToRgb(hex);
	if (!rgb) return false;
	const next = rgbToHsv(...rgb);
	hsv = { h: next.s === 0 ? hsv.h : next.h, s: next.s, v: next.v };
	renderPicker();
	return true;
}

// Persist the current color as the chosen button color and push it to tabs.
function persistCurrent() {
	const hex = currentHex();
	save({ purpleButtonColor: hex });
	broadcast({ buttonColor: hex });
}

// onPick gets the pointer position within the element, each axis 0–1.
function makeDrag(el, onPick) {
	let dragging = false;
	const pick = (e) => {
		const rect = el.getBoundingClientRect();
		onPick(clamp01((e.clientX - rect.left) / rect.width), clamp01((e.clientY - rect.top) / rect.height));
		renderPicker();
		broadcastPreview();
	};
	el.addEventListener("pointerdown", (e) => {
		dragging = true;
		el.setPointerCapture(e.pointerId);
		pick(e);
	});
	el.addEventListener("pointermove", (e) => {
		if (dragging) pick(e);
	});
	const end = () => {
		if (!dragging) return;
		dragging = false;
		persistCurrent();
	};
	el.addEventListener("pointerup", end);
	el.addEventListener("pointercancel", end);
}

makeDrag(svArea, (x, y) => {
	hsv.s = x;
	hsv.v = 1 - y;
});
makeDrag(hueArea, (x) => {
	hsv.h = x * 360;
});

// Editable hex field: live-preview while typing valid values, normalize/commit
// on blur or Enter.
// True once this edit has previewed a valid color in the tabs.
let hexPreviewed = false;
hexInput.addEventListener("input", () => {
	if (setFromHex(hexInput.value)) {
		hexPreviewed = true;
		broadcastPreview();
	}
});
hexInput.addEventListener("change", () => {
	// Invalid input reverts to the last good value. That value is saved only if
	// this edit previewed it; otherwise, in the default state, it is just the
	// placeholder swatch, and saving it would switch the native buttons to a
	// recolor the player never chose.
	const valid = setFromHex(hexInput.value);
	hexInput.value = currentHex().toUpperCase();
	if (valid || hexPreviewed) persistCurrent();
	hexPreviewed = false;
});
hexInput.addEventListener("keydown", (e) => {
	if (e.key === "Enter") hexInput.blur();
});

function addFavButton(parent, className, label, onClick) {
	const button = document.createElement("button");
	button.type = "button";
	button.className = className;
	button.title = label;
	button.setAttribute("aria-label", label);
	button.addEventListener("click", onClick);
	parent.appendChild(button);
	return button;
}

function renderFavorites() {
	favRow.replaceChildren();
	for (const hex of favorites) {
		const item = document.createElement("span");
		item.className = "fav-item";
		favRow.appendChild(item);
		const swatch = addFavButton(item, "fav-swatch", hex.toUpperCase(), () => {
			if (setFromHex(hex)) persistCurrent();
		});
		swatch.style.backgroundColor = hex;

		addFavButton(item, "fav-remove", `Remove ${hex.toUpperCase()}`, () => {
			const index = favorites.indexOf(hex);
			setFavorites(favorites.filter((c) => c.toLowerCase() !== hex.toLowerCase()));
			// The clicked button is gone: keep focus in the row.
			favRow.querySelectorAll(".fav-swatch, .fav-add")[index].focus();
		}).textContent = "×";
	}
	if (favorites.length < MAX_FAVS) {
		addFavButton(favRow, "fav-add", "Save current color", addCurrentFavorite).textContent = "+";
	}
}

function setFavorites(colors) {
	favorites = colors;
	save({ favoriteColors: favorites });
	renderFavorites();
}

function addCurrentFavorite() {
	const hex = currentHex();
	if (!favorites.some((c) => c.toLowerCase() === hex)) setFavorites([...favorites, hex]);
}

toggle.addEventListener("change", () => {
	const isNight = toggle.checked;
	artworkToggle.disabled = !isNight;
	save({ nightMode: isNight });
	broadcast({ nightMode: isNight });
});

artworkToggle.addEventListener("change", () => {
	save({ nightAssets: artworkToggle.checked });
});

resetColor.addEventListener("click", () => {
	// Show the native-green swatch in the picker, but store/broadcast the sentinel
	// so the content script drops the override entirely (vanilla buttons).
	setFromHex(DEFAULT_SWATCH);
	save({ purpleButtonColor: DEFAULT_STATE });
	broadcast({ buttonColor: DEFAULT_STATE });
});

chrome.storage.local
	.get({ nightMode: true, nightAssets: true, purpleButtonColor: DEFAULT_STATE, favoriteColors: null })
	.then((res) => {
		toggle.checked = res.nightMode !== false;
		artworkToggle.checked = res.nightAssets !== false;
		artworkToggle.disabled = !toggle.checked;
		// The default state, or an unreadable stored color, shows the default swatch.
		if (!setFromHex(res.purpleButtonColor)) setFromHex(DEFAULT_SWATCH);
		// Drop anything in the favorites list that isn't a #rrggbb color, so one
		// bad entry can't stop the strip (and its "+" button) from rendering.
		favorites = Array.isArray(res.favoriteColors)
			? res.favoriteColors.filter((c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c))
			: SEED_FAVS;
		if (res.favoriteColors === null) save({ favoriteColors: favorites });
		renderFavorites();
	})
	.catch((error) => console.error("Travian Dark Mode: could not load settings", error))
	.finally(() => requestAnimationFrame(() => document.body.classList.remove("loading")));
