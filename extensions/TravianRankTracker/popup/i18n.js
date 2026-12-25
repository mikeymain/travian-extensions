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
	const primary = String(globalThis.navigator?.language).toLowerCase().split(/[-_]/)[0];
	return isI18nLang(primary) ? primary : "en";
}

/** Active UI language code, resolved once per popup load. */
const I18N_CURRENT = readSavedLang() || detectBrowserLang();

/**
 * Translate an English UI string, substituting `{name}` placeholders.
 * Unknown keys fall back to the English text.
 */
function t(key, vars) {
	const text = I18N_DICTS[I18N_CURRENT]?.[key] || key;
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
 * Translate every marked element: `data-i18n` sets the text,
 * `data-i18n-title` / `-aria` / `-placeholder` set the matching attribute.
 * The attribute value is the English key.
 */
function applyI18n() {
	for (const el of document.querySelectorAll("[data-i18n]")) {
		el.textContent = t(el.getAttribute("data-i18n"));
	}
	for (const [marker, attr] of I18N_ATTRS) {
		for (const el of document.querySelectorAll(`[${marker}]`)) {
			el.setAttribute(attr, t(el.getAttribute(marker)));
		}
	}
}

/** Save the language and reload the popup so every string re-renders. */
function setUiLang(code) {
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
	button.querySelector(".lang-code").textContent = I18N_CURRENT.toUpperCase();

	const items = I18N_LANGS.map((lang) => {
		const item = h("button", "lang-item", lang.name);
		const isCurrent = lang.code === I18N_CURRENT;
		item.type = "button";
		item.lang = lang.code;
		item.setAttribute("aria-pressed", String(isCurrent));
		if (isCurrent) item.setAttribute("aria-current", "true");
		item.addEventListener("click", () => {
			if (isCurrent) menu.hidePopover();
			else setUiLang(lang.code);
		});
		return item;
	});
	menu.replaceChildren(...items);
}

applyDocumentLang();
