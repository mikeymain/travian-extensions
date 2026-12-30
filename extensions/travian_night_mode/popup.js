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
const typeList = document.getElementById("typeList");
const customList = document.getElementById("customList");
const customTemplate = document.getElementById("customTemplate");
const pickButton = document.getElementById("pickButton");
const pickHint = document.getElementById("pickHint");

// The game's own green per button type, shown in the picker while no color is picked.
const DEFAULT_SWATCHES = {
	round: "#546e39",
	text: "#7cb029",
	framed: "#5d8137",
	outline: "#427107",
};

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
		const custom = selectedCustom();
		broadcast(
			custom
				? { buttonColors, customButtons: customButtons.with(customButtons.indexOf(custom), { ...custom, color: currentHex(), on: true }) }
				: { buttonColors: { ...buttonColors, [buttonType]: currentHex() }, customButtons },
		);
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
// Colors in use by button type; a type without one keeps the game's look.
let buttonColors = {};
// Every picked color, so a type that is switched off gets it back when switched on.
let savedButtonColors = {};
// Single buttons picked on the page: { name, kind, selector, color, on }.
let customButtons = [];
// A button type, or "c" plus the index of a single button.
let buttonType = "round";

const selectedCustom = () => (/^c\d+$/.test(buttonType) ? customButtons[buttonType.slice(1)] : undefined);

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

// Each dot shows the color in use: the picked one, or the game's own.
function renderTypes() {
	customList.replaceChildren(
		...customButtons.map((button, i) => {
			const row = customTemplate.content.cloneNode(true);
			const [radio, toggle] = row.querySelectorAll("input");
			radio.value = toggle.value = `c${i}`;
			row.querySelector(".type-name").textContent = button.name;
			row.querySelector(".type").title = button.name;
			toggle.setAttribute("aria-label", `Custom color for ${button.name}`);
			return row;
		}),
	);
	for (const row of typeList.querySelectorAll(".type")) {
		const [radio, toggle] = row.querySelectorAll("input");
		const custom = customButtons[radio.value.slice(1)];
		radio.checked = radio.value === buttonType;
		toggle.checked = custom ? custom.on !== false : radio.value in buttonColors;
		row.querySelector(".type-dot").style.backgroundColor =
			custom?.color ?? buttonColors[radio.value] ?? DEFAULT_SWATCHES[radio.value];
	}
	resetColor.textContent = selectedCustom() ? "Remove this button" : `Reset ${buttonType} buttons to default`;
}

// Point the picker at a button type or single button.
function selectType(type) {
	buttonType = type;
	// No pick, or an unreadable stored color, shows the game's own color.
	if (!setFromHex(selectedCustom()?.color ?? savedButtonColors[type])) setFromHex(DEFAULT_SWATCHES[type]);
	renderTypes();
}

function setButtonColors(colors) {
	buttonColors = colors;
	save({ shapeColors: buttonColors, savedShapeColors: savedButtonColors });
	broadcast({ buttonColors, customButtons });
	renderTypes();
}

function setCustomButtons(buttons) {
	customButtons = buttons;
	save({ customButtons });
	broadcast({ buttonColors, customButtons });
	renderTypes();
}

function updateCustom(custom, changes) {
	setCustomButtons(customButtons.with(customButtons.indexOf(custom), { ...custom, ...changes }));
}

// Persist the current color for the selected button or type and push it to tabs.
function persistCurrent() {
	const custom = selectedCustom();
	if (custom) {
		updateCustom(custom, { color: currentHex(), on: true });
		return;
	}
	savedButtonColors = { ...savedButtonColors, [buttonType]: currentHex() };
	setButtonColors({ ...buttonColors, [buttonType]: currentHex() });
}

// Give the selected button or type its normal look again.
function switchTypeOff() {
	const custom = selectedCustom();
	if (custom) {
		updateCustom(custom, { on: false });
		return;
	}
	const { [buttonType]: _, ...rest } = buttonColors;
	setButtonColors(rest);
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
	pickButton.disabled = !isNight;
	save({ nightMode: isNight });
	broadcast({ nightMode: isNight });
});

artworkToggle.addEventListener("change", () => {
	save({ nightAssets: artworkToggle.checked });
});

resetColor.addEventListener("click", () => {
	const custom = selectedCustom();
	if (custom) {
		buttonType = "round";
		setCustomButtons(customButtons.filter((button) => button !== custom));
	} else {
		delete savedButtonColors[buttonType];
		switchTypeOff();
	}
	selectType(buttonType);
});

typeList.addEventListener("change", ({ target }) => {
	// Read first: selecting redraws the rows.
	const { name, value, checked } = target;
	selectType(value);
	if (name === "typeOn") {
		if (checked) persistCurrent();
		else switchTypeOff();
	}
	// Redrawn rows lose focus: give it back to the same control.
	typeList.querySelector(`input[name="${name}"][value="${value}"]`).focus();
});

// The popup closes when the page is clicked, so the page takes it from here.
pickButton.addEventListener("click", async () => {
	// A type without a picked color shows the game's green, which would make the
	// new button look unchanged: start it on a favorite instead.
	const isPicked = selectedCustom() || savedButtonColors[buttonType];
	const pickColor = isPicked ? currentHex() : (favorites[0] ?? SEED_FAVS[0]);
	try {
		const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
		await chrome.tabs.sendMessage(tab.id, { pickColor });
		window.close();
	} catch {
		pickHint.textContent = "Open a Travian page and refresh it first.";
	}
});

// purpleButtonColor: the single color saved before 2.7.38, for every type.
chrome.storage.local
	.get({ nightMode: true, nightAssets: true, shapeColors: null, savedShapeColors: {}, customButtons: [], editButton: null, purpleButtonColor: null, favoriteColors: null })
	.then((res) => {
		toggle.checked = res.nightMode !== false;
		artworkToggle.checked = res.nightAssets !== false;
		artworkToggle.disabled = !toggle.checked;
		pickButton.disabled = !toggle.checked;
		const stored =
			res.shapeColors ??
			Object.fromEntries(Object.keys(DEFAULT_SWATCHES).map((type) => [type, res.purpleButtonColor]));
		buttonColors = Object.fromEntries(Object.entries(stored).filter(([, color]) => hexToRgb(color)));
		savedButtonColors = { ...res.savedShapeColors, ...buttonColors };
		customButtons = (Array.isArray(res.customButtons) ? res.customButtons : []).filter((b) => hexToRgb(b?.color));
		// Open on a button that was just picked on the page.
		if (res.editButton) save({ editButton: null });
		selectType(customButtons[res.editButton?.slice(1)] ? res.editButton : buttonType);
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
