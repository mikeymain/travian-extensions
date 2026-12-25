/**
 * Rank Tracker popup — UI localization.
 *
 * Loaded before format.js. Dictionaries live in popup/i18n/<code>.js and fill
 * `I18N_DICTS.<code> = { "English text": "Translation" }`. Keys are the exact
 * English UI text; English needs no dictionary. Data identifiers (Top 10
 * labels, DATASETS_CONFIG labels, saved groups) are never translated at the
 * source: only their displayed text goes through `t()`.
 */

/** Supported UI languages: code, native name, optional text direction. */
const I18N_LANGS = [
	{ code: "en", name: "English" },
	{ code: "de", name: "Deutsch" },
	{ code: "ar", name: "العربية", dir: "rtl" },
	{ code: "tr", name: "Türkçe" },
	{ code: "ru", name: "Русский" },
	{ code: "es", name: "Español" },
	{ code: "pt", name: "Português" },
	{ code: "pl", name: "Polski" },
	{ code: "fr", name: "Français" },
	{ code: "it", name: "Italiano" },
];

/** Translation dictionaries by language code; filled by popup/i18n/<code>.js. */
var I18N_DICTS = globalThis.I18N_DICTS || {};

/** localStorage key holding the chosen UI language. */
const I18N_STORAGE_KEY = "uiLang";

/** Whether `code` is a supported UI language. */
function isI18nLang(code) {
	return I18N_LANGS.some((lang) => lang.code === code);
}

/** Saved UI language, or null when unset, invalid or storage is unavailable. */
function readSavedLang() {
	try {
		const saved = localStorage.getItem(I18N_STORAGE_KEY);
		return isI18nLang(saved) ? saved : null;
	} catch {
		return null;
	}
}

/** Best supported match for the browser language, or "en". */
function detectBrowserLang() {
	const raw = typeof navigator !== "undefined" ? navigator.language : "";
	const primary = String(raw || "").toLowerCase().split(/[-_]/)[0];
	return isI18nLang(primary) ? primary : "en";
}

/** Active UI language code, resolved once per popup load. */
const I18N_CURRENT = readSavedLang() || detectBrowserLang();

/**
 * Active UI language code, for locale-aware formatting.
 *
 * @returns {string}
 */
function uiLocale() {
	return I18N_CURRENT;
}

/**
 * Translate an English UI string, substituting `{name}` placeholders.
 * Unknown keys fall back to the English text.
 *
 * @param {string} key - Exact English text.
 * @param {Object<string, string|number>} [vars] - Placeholder values.
 * @returns {string}
 */
function t(key, vars) {
	const dict = I18N_DICTS[I18N_CURRENT];
	const text = dict && Object.hasOwn(dict, key) && dict[key] ? dict[key] : key;
	if (!vars) return text;
	return text.replace(/\{(\w+)\}/g, (match, name) => (Object.hasOwn(vars, name) ? String(vars[name]) : match));
}

/** Attribute → translated target, for the `data-i18n-*` markers. */
const I18N_ATTRS = [
	["data-i18n-title", "title"],
	["data-i18n-aria", "aria-label"],
	["data-i18n-placeholder", "placeholder"],
];

/**
 * Translate every marked element under `root`: `data-i18n` sets the text,
 * `data-i18n-title` / `-aria` / `-placeholder` set the matching attribute.
 * The attribute value is the English key.
 *
 * @param {ParentNode} [root=document]
 */
function applyI18n(root = document) {
	if (!root?.querySelectorAll) return;
	for (const el of root.querySelectorAll("[data-i18n]")) {
		el.textContent = t(el.getAttribute("data-i18n"));
	}
	for (const [marker, attr] of I18N_ATTRS) {
		for (const el of root.querySelectorAll(`[${marker}]`)) {
			el.setAttribute(attr, t(el.getAttribute(marker)));
		}
	}
}

/**
 * Save the language and reload the popup so every string re-renders.
 *
 * @param {string} code
 */
function setUiLang(code) {
	if (!isI18nLang(code)) return;
	try {
		localStorage.setItem(I18N_STORAGE_KEY, code);
	} catch {
		// Storage unavailable: the choice cannot persist.
	}
	location.reload();
}

/** Set `<html lang>` and `dir` from the active language. */
function applyDocumentLang() {
	if (typeof document === "undefined" || !document.documentElement) return;
	const lang = I18N_LANGS.find((entry) => entry.code === I18N_CURRENT);
	document.documentElement.lang = I18N_CURRENT;
	document.documentElement.dir = lang?.dir || "ltr";
}

/** Build the language list inside #lang-menu and label #btn-lang. */
function initLanguageMenu() {
	const button = document.getElementById("btn-lang");
	const menu = document.getElementById("lang-menu");
	if (!button || !menu) return;
	const code = button.querySelector(".lang-code");
	if (code) code.textContent = I18N_CURRENT.toUpperCase();

	const items = I18N_LANGS.map((lang) => {
		const item = document.createElement("button");
		item.type = "button";
		item.className = "lang-item";
		item.textContent = lang.name;
		item.lang = lang.code;
		item.setAttribute("aria-pressed", String(lang.code === I18N_CURRENT));
		if (lang.code === I18N_CURRENT) item.setAttribute("aria-current", "true");
		item.addEventListener("click", () => {
			if (lang.code === I18N_CURRENT) menu.hidePopover();
			else setUiLang(lang.code);
		});
		return item;
	});
	menu.replaceChildren(...items);
}

applyDocumentLang();
