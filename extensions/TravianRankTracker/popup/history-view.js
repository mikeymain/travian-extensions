/** History view: chart, metric picker, groups, compare box, wheel zoom and the toolbar controls. */

/** Incremented per loadGraph call; stale async loads bail out. */
let graphLoadVersion = 0;

/** Saved metric groups `{name: [datasetLabels]}` for the current chart. */
let hvGroups = {};

/** Read chart colours and fonts from the CSS tokens on :root. */
function hvTokens() {
	const css = getComputedStyle(document.documentElement);
	const read = (name) => css.getPropertyValue(name).trim();
	return {
		grid: read("--chart-grid"),
		tick: read("--chart-tick"),
		selectFill: read("--chart-select-fill"),
		selectLine: read("--chart-select-line"),
		tooltipBg: read("--chart-tooltip-bg"),
		fontNum: read("--font-num"),
		text: read("--text"),
		muted: read("--muted"),
	};
}

/** Set aria-pressed on every button of a segmented group. */
function hvSetPressed(groupId, match) {
	document.querySelectorAll(`#${groupId} .seg-btn`).forEach((btn) => {
		btn.setAttribute("aria-pressed", String(match(btn)));
	});
}

/** True when at least one metric is shown and every shown metric is a raiding one. */
function hvRaidingOnly(shown) {
	const visible = DATASETS_CONFIG.filter((_, i) => shown[i]);
	return visible.length > 0 && visible.every((cfg) => RESET_VALUE_KEYS.includes(cfg.key));
}

/** Persist dataset visibility as `graphPrefs` (true = hidden). */
async function hvPersistPrefs(chart) {
	const { graphPrefs = {} } = await api.storage.local.get("graphPrefs");
	chart.data.datasets.forEach((d, i) => {
		graphPrefs[d.storageLabel] = !chart.isDatasetVisible(i);
	});
	await api.storage.local.set({ graphPrefs });
}

/** Close the compare box. */
function hvCloseCompare() {
	document.getElementById("compare-box").dataset.open = "false";
}

function hvSetZoomResetHidden(hidden) {
	document.getElementById("btn-zoom-reset").hidden = hidden;
}

/** Render deltas and the average plotted value over the selected time range. */
function hvUpdateCompareBox(chart, startIdx, endIdx, timestamps) {
	if (startIdx === endIdx) {
		hvCloseCompare();
		return;
	}

	const i1 = Math.min(startIdx, endIdx);
	const i2 = Math.max(startIdx, endIdx);
	const timeDiffHours = (timestamps[i2] - timestamps[i1]) / HOUR_MS;
	const velocity = popupState.isVelocityMode;
	const labels = chart.data.labels;

	const head = h("div", "cmp-head");
	head.append(h("span", "cmp-range", `${labels[i1]} → ${labels[i2]}`));
	if (timeDiffHours > 0 && !velocity) {
		head.append(h("span", "cmp-span", `${Math.round(timeDiffHours * 10) / 10}h`));
	}

	const list = h("ul", "cmp-list");
	chart.data.datasets.forEach((ds, dsIndex) => {
		if (!chart.isDatasetVisible(dsIndex)) return;
		const edges = compareEdgeValues(ds.comparisonData || ds.data, i1, i2);
		if (!edges) return;
		const diff = edges.end - edges.start;

		const improved = ds.yAxisID === "y" ? diff < 0 : diff > 0;
		const sign = diff > 0 ? "+" : "";
		const item = h("li", "cmp-item");
		const swatch = h("span", "swatch");
		swatch.style.setProperty("--c", ds.borderColor);
		const cls = diff === 0 ? "d--flat" : improved ? "d--up" : "d--down";
		const val = h("span", `cmp-val ${cls}`, `${sign}${fmtCompact(diff)}`);
		val.title = `${sign}${fmtNum(diff)}`;
		const perHour = ds.perHour || velocity;
		let rate = perHour ? "/h" : "";
		if (!perHour && timeDiffHours > 0) {
			const hourly = Math.round((diff / timeDiffHours) * 10) / 10;
			rate = `${sign}${fmtCompact(hourly)}/h`;
		}
		item.append(swatch, h("span", "cmp-label", ds.displayLabel), val, h("span", "cmp-rate", rate));
		const average = compareRangeAverage(ds.data, timestamps, i1, i2);
		if (average != null) {
			const unit = perHour ? " /h" : "";
			const value = average.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
			const avg = h("span", "cmp-average", t("Avg {value}{unit}", { value, unit }));
			avg.title = t("Time-weighted average: {value}{unit}", { value, unit });
			item.append(avg);
		}
		list.append(item);
	});

	const box = document.getElementById("compare-box");
	box.replaceChildren(head, list.children.length ? list : h("p", "cmp-empty", t("No data in range for visible metrics")));
	box.dataset.open = "true";
}

/** Reflect dataset visibility into the picker chips. */
function hvSyncPicker(chart) {
	document.querySelectorAll("#metric-picker .chip-metric").forEach((btn) => {
		btn.setAttribute("aria-pressed", String(chart.isDatasetVisible(Number(btn.dataset.index))));
	});
}

/** Redraw after a visibility change, then reflect and save it. */
async function hvVisibilityChanged(chart) {
	chart.update("none");
	hvSyncPicker(chart);
	hvCloseCompare();
	await hvPersistPrefs(chart);
}

/** Show the points from index `min` to `max`; undefined shows all. */
function hvSetXRange(chart, min, max, mode) {
	chart.options.scales.x.min = min;
	chart.options.scales.x.max = max;
	chart.update(mode);
}

/** METRIC_GROUPS ids stacked per picker column, so the columns end up about equally tall. */
const PICKER_COLUMNS = [["weekly"], ["overview", "culture"], ["production"], ["population", "military"]];

/** Render METRIC_GROUPS into #metric-picker as toggle chips. */
function hvRenderPicker(chart) {
	const renderSection = (group) => {
		const section = h("div", "picker-group");
		const chips = h("div", "picker-chips");
		for (const key of group.keys) {
			const index = DATASETS_CONFIG.findIndex((cfg) => cfg.key === key);
			const cfg = DATASETS_CONFIG[index];
			const btn = h("button", "chip-metric");
			btn.type = "button";
			btn.dataset.index = String(index);
			if (cfg.dash) btn.dataset.dash = "1";
			btn.style.setProperty("--c", cfg.color);
			btn.setAttribute("aria-pressed", String(chart.isDatasetVisible(index)));
			btn.title = t(cfg.label);
			btn.append(h("span", "swatch"), h("span", "chip-label", t(METRIC_SHORT_LABELS[cfg.key] || cfg.label)));
			btn.addEventListener("click", () => {
				if (chart !== window.myChart) return;
				chart.setDatasetVisibility(index, !chart.isDatasetVisible(index));
				hvVisibilityChanged(chart);
			});
			chips.append(btn);
		}
		section.append(h("span", "picker-title", t(group.title)), chips);
		return section;
	};
	document.getElementById("metric-picker").replaceChildren(...PICKER_COLUMNS.map((ids) => {
		const column = h("div", "picker-column");
		column.append(...ids.map((id) => renderSection(METRIC_GROUPS.find((group) => group.id === id))));
		return column;
	}));
}

/** Render saved groups into #group-list. */
function hvRenderGroups(chart) {
	const chips = Object.entries({ Ranks: DEFAULT_GRAPH_RANKS, ...hvGroups }).map(([groupName, savedLabels]) => {
		const groupLabels = savedLabels.map((label) => RETIRED_METRIC_LABELS[label] ?? label);
		const chip = h("span", "group-chip");
		// The built-in "Ranks" group is translated; saved groups keep the user's own name.
		const builtIn = !Object.hasOwn(hvGroups, groupName);
		const name = h("button", "group-chip-name", builtIn ? t(groupName) : groupName);
		name.type = "button";
		name.addEventListener("click", () => {
			if (chart !== window.myChart) return;
			// If ANY in group are hidden → show all; else → hide all
			const anyHidden = chart.data.datasets.some(
				(ds, i) => groupLabels.includes(ds.storageLabel) && !chart.isDatasetVisible(i),
			);
			chart.data.datasets.forEach((ds, i) => {
				if (groupLabels.includes(ds.storageLabel)) chart.setDatasetVisibility(i, anyHidden);
			});
			hvVisibilityChanged(chart);
		});
		chip.append(name);
		if (!builtIn) {
			const del = h("button", "group-chip-x", "×");
			del.type = "button";
			del.setAttribute("aria-label", t("Delete group {name}", { name: groupName }));
			del.addEventListener("click", async () => {
				delete hvGroups[groupName];
				await api.storage.local.set({ customGroups: hvGroups });
				if (chart === window.myChart) hvRenderGroups(chart);
			});
			chip.append(del);
		}
		return chip;
	});
	document.getElementById("group-list").replaceChildren(...chips);
}

/** Popup open: drop the wheel zoom if the graph was last shown or zoomed over 30 minutes ago. */
async function hvExpireZoom() {
	const { graphSeen } = await api.storage.local.get("graphSeen");
	if (Date.now() - graphSeen > 30 * 60_000) await api.storage.local.remove("graphZoom");
}

/** Wheel zoom (mouse-centred) and Shift+wheel pan on the chart canvas. */
function hvInitChartZoom(canvas) {
	let updating = false;
	canvas.addEventListener("wheel", (e) => {
		e.preventDefault();
		const chart = window.myChart;
		if (!chart || updating) return;
		updating = true;
		requestAnimationFrame(() => {
			const total = chart.data.labels.length;
			let min = chart.options.scales.x.min ?? 0;
			let max = chart.options.scales.x.max ?? total - 1;
			const range = max - min;

			if (e.shiftKey) {
				let pan = Math.ceil(range * 0.05) * Math.sign(e.deltaY) || Math.sign(e.deltaY);
				if (min + pan < 0) pan = -min;
				if (max + pan >= total) pan = total - 1 - max;
				min += pan;
				max += pan;
			} else {
				const appZoom = parseFloat(document.body.style.zoom) || 1.0;
				const rect = canvas.getBoundingClientRect();
				const offsetX = (e.clientX - rect.left) / appZoom;
				const { left, right } = chart.chartArea;
				const ratio = Math.max(0, Math.min(1,
					(Math.max(left, Math.min(right, offsetX)) - left) / (right - left))) || 0.5;
				const amount = Math.max(2, Math.ceil(range * 0.15));

				if (e.deltaY < 0) {
					if (max - min <= 4) {
						updating = false;
						return;
					}
					min += amount * ratio;
					max -= amount * (1 - ratio);
				} else {
					min -= amount * ratio;
					max += amount * (1 - ratio);
				}
				min = Math.max(0, min);
				max = Math.min(total - 1, max);
			}

			api.storage.local.set({ graphZoom: { min, max }, graphSeen: Date.now() });
			api.storage.local.remove("graphRange");
			hvSetPressed("seg-range", () => false);
			hvSetXRange(chart, min, max, "none");
			hvSetZoomResetHidden(min <= 0 && max >= total - 1);
			updating = false;
		});
	}, { passive: false });
}

/** Show or hide the empty state and the canvas. */
function hvShowEmpty(empty) {
	document.getElementById("rankChart").hidden = empty;
	document.getElementById("chart-empty").hidden = !empty;
}

/**
 * Load history from storage, process it, and render the Chart.js graph.
 *
 * @param {string} filter      - "all" for raw points, or a GRAPH_INTERVALS key.
 * @param {string} storageKey    - `history_<origin>`.
 */
async function loadGraph(filter, storageKey) {
	const loadVersion = ++graphLoadVersion;

	const res = await api.storage.local.get([storageKey, "graphPrefs", "graphZoom", "graphRange"]);
	if (loadVersion !== graphLoadVersion) return;
	const hist = res[storageKey] || [];
	const prefs = res.graphPrefs;
	let { min, max } = res.graphZoom || {};
	const isHidden = (cfg) => prefs
		? (prefs[cfg.storageLabel ?? cfg.label] ?? cfg.defHidden)
		: !DEFAULT_GRAPH_RANKS.includes(cfg.label);

	hvCloseCompare();
	hvSetZoomResetHidden(min === undefined && max === undefined);

	if (!hist.length) {
		window.myChart?.destroy();
		window.myChart = null;
		document.getElementById("metric-picker").replaceChildren();
		document.getElementById("group-list").replaceChildren();
		hvShowEmpty(true);
		return;
	}
	hvShowEmpty(false);
	api.storage.local.set({ graphSeen: Date.now() });

	const prepared = withHourlyIncome(prepareHistory(hist));
	const intervalMs = GRAPH_INTERVALS[filter];
	const observations = intervalMs ? aggregateInterval(prepared, intervalMs) : interpolateGaps(prepared);
	let data = observations;
	if (!(min >= 0 && max > min && max < data.length)) {
		min = max = undefined;
		hvSetZoomResetHidden(true);
	}
	if (popupState.isVelocityMode) {
		data = intervalMs ? intervalVelocity(data, prepared) : withRolling3h(toVelocity(data), prepared);
	}

	// A quick range (3h … 1w) always anchors to the newest point.
	const rangeHours = Number(res.graphRange) || 0;
	hvSetPressed("seg-range", (b) => Number(b.dataset.h) === rangeHours);
	// 1w on a raiding-only graph spans the game week: Monday 00:00 to now.
	const raidingOnly = hvRaidingOnly(DATASETS_CONFIG.map((cfg) => !isHidden(cfg)));
	const win = rangeHours ? rangeWindow(data.map((x) => x.timestamp), rangeHours, rangeHours === 168 && raidingOnly) : null;
	if (win) {
		({ min, max } = win);
		hvSetZoomResetHidden(true);
	}

	// Refresh canvas (prevents stale wheel listeners)
	const oldCanvas = document.getElementById("rankChart");
	const canvas = oldCanvas.cloneNode(true);
	oldCanvas.replaceWith(canvas);

	window.myChart?.destroy();
	const tokens = hvTokens();
	Chart.defaults.color = tokens.tick;
	Chart.defaults.borderColor = tokens.grid;
	Chart.defaults.font.family = tokens.fontNum;

	const timestamps = data.map((x) => x.timestamp);
	const seriesFor = (cfg) => {
		if (cfg.perHour) return observations.map(point => point[cfg.key] ?? null);
		const raw = data.map((x) => (cfg.ceil && x[cfg.key] != null ? Math.ceil(x[cfg.key]) : x[cfg.key] ?? null));
		return popupState.isVelocityMode && !intervalMs ? smoothSeries(raw, RATE_SMOOTH_RADIUS) : raw;
	};
	const datasets = DATASETS_CONFIG.map((cfg) => {
		const raidRate = popupState.isVelocityMode && RESET_VALUE_KEYS.includes(cfg.key);
		return {
			label: cfg.label,
			displayLabel: t(cfg.label),
			storageLabel: cfg.storageLabel ?? cfg.label,
			perHour: !!cfg.perHour || raidRate,
			hourlyResources: !!cfg.perHour || (!popupState.isVelocityMode && cfg.key === "valProd"),
			data: seriesFor(cfg),
			comparisonData: !popupState.isVelocityMode && RESET_VALUE_KEYS.includes(cfg.key)
				? data.map((point) => point[changeKey(cfg.key)] ?? null) : null,
			borderColor: cfg.color,
			backgroundColor: cfg.color,
			pointBackgroundColor: cfg.color,
			pointBorderColor: tokens.tooltipBg,
			borderDash: cfg.dash || [],
			yAxisID: cfg.axis,
			hidden: isHidden(cfg),
			spanGaps: true,
		};
	});

	const chart = new Chart(canvas.getContext("2d"), {
		type: "line",
		data: { labels: data.map((x) => hvPointLabel(x.timestamp, filter)), datasets },
		options: hvChartOptions(tokens, { min, max }),
		plugins: [hvDragComparePlugin(timestamps, tokens), hvValueAxisPlugin()],
	});
	chart.$hvTimestamps = timestamps;
	window.myChart = chart;

	hvInitChartZoom(canvas);
	hvRenderPicker(chart);

	const groupsRes = await api.storage.local.get(["customGroups"]);
	if (chart !== window.myChart) return;
	hvGroups = groupsRes.customGroups || {};
	hvRenderGroups(chart);
}

/** Reload the graph for the active server with the stored filter. */
async function hvReload() {
	if (!popupState.activeServerOrigin) return;
	const { graphFilter } = await api.storage.local.get("graphFilter");
	loadGraph(normalizeGraphFilter(graphFilter), appHistoryKey(popupState.activeServerOrigin));
}

/** Close the group form. */
function hvCloseGroupForm() {
	document.getElementById("group-form").hidden = true;
}

/** Run `handler(button)` on a click in a segmented group. */
function hvOnSegClick(groupId, handler) {
	document.querySelectorAll(`#${groupId} .seg-btn`).forEach((btn) => {
		btn.addEventListener("click", () => handler(btn));
	});
}

/** Wire the History toolbar: data filter, scale mode, zoom reset, clear, and saved groups. */
function initHistoryControls() {
	hvOnSegClick("seg-filter", async (btn) => {
		const filter = btn.dataset.f;
		hvSetPressed("seg-filter", (b) => b.dataset.f === filter);
		await api.storage.local.remove("graphZoom");
		await api.storage.local.set({ graphFilter: filter });
		await hvReload();
	});

	hvOnSegClick("seg-mode", async (btn) => {
		const rate = btn.dataset.mode === "rate";
		if (rate === popupState.isVelocityMode) return;
		popupState.isVelocityMode = rate;
		hvSetPressed("seg-mode", (b) => (b.dataset.mode === "rate") === rate);
		await api.storage.local.set({ velocityMode: rate });
		await hvReload();
	});

	document.getElementById("btn-zoom-reset").addEventListener("click", async (e) => {
		const chart = window.myChart;
		if (!chart) return;
		hvSetXRange(chart);
		e.currentTarget.hidden = true;
		hvSetPressed("seg-range", () => false);
		await api.storage.local.remove(["graphZoom", "graphRange"]);
	});

	hvOnSegClick("seg-range", async (btn) => {
		// Clicking the active range again shows everything.
		const active = btn.getAttribute("aria-pressed") === "true";
		const hours = Number(btn.dataset.h);
		const chart = window.myChart;
		const raidingOnly = chart && hvRaidingOnly(DATASETS_CONFIG.map((_, i) => chart.isDatasetVisible(i)));
		const win = chart && !active ? rangeWindow(chart.$hvTimestamps, hours, hours === 168 && raidingOnly) : null;
		hvSetPressed("seg-range", (b) => !active && b === btn);
		if (active) await api.storage.local.remove(["graphRange", "graphZoom"]);
		else {
			await api.storage.local.set({ graphRange: hours });
			await api.storage.local.remove("graphZoom");
		}
		hvSetZoomResetHidden(true);
		if (!chart) return;
		hvSetXRange(chart, win?.min, win?.max);
		hvCloseCompare();
	});

	document.getElementById("btn-group-none").addEventListener("click", async () => {
		const chart = window.myChart;
		if (!chart) return;
		const newPrefs = {};
		chart.data.datasets.forEach((ds, i) => {
			chart.setDatasetVisibility(i, false);
			newPrefs[ds.storageLabel] = true;
		});
		chart.update("none");
		hvSyncPicker(chart);
		hvCloseCompare();
		await api.storage.local.set({ graphPrefs: newPrefs });
	});

	const form = document.getElementById("group-form");
	const nameInput = document.getElementById("group-name");
	document.getElementById("btn-group-save").addEventListener("click", () => {
		form.hidden = false;
		nameInput.value = "";
		nameInput.focus();
	});
	document.getElementById("btn-group-cancel").addEventListener("click", hvCloseGroupForm);
	form.addEventListener("keydown", (e) => {
		if (e.key === "Escape") {
			e.preventDefault();
			hvCloseGroupForm();
		}
	});
	form.addEventListener("submit", async (e) => {
		e.preventDefault();
		const chart = window.myChart;
		const name = nameInput.value.trim();
		if (!chart || !name) return;
		const visible = chart.data.datasets.filter((_, i) => chart.isDatasetVisible(i)).map((ds) => ds.storageLabel);
		if (visible.length === 0) return;
		if (name in hvGroups && !confirm(t("Replace group \"{name}\"?", { name }))) return;
		hvGroups = { ...hvGroups, [name]: visible };
		await api.storage.local.set({ customGroups: hvGroups });
		hvCloseGroupForm();
		if (chart === window.myChart) hvRenderGroups(chart);
	});
}

/** Reflect stored graphFilter / velocityMode into the toolbar and popupState; returns the filter. */
async function syncHistoryControls() {
	const { graphFilter, velocityMode } = await api.storage.local.get(["graphFilter", "velocityMode"]);
	const filter = normalizeGraphFilter(graphFilter);
	popupState.isVelocityMode = velocityMode === true;
	hvSetPressed("seg-filter", (b) => b.dataset.f === filter);
	hvSetPressed("seg-mode", (b) => (b.dataset.mode === "rate") === popupState.isVelocityMode);
	return filter;
}
