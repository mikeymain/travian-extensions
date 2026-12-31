# Rank Tracker

Records player statistics and displays rankings, historical changes and comparison graphs.

**Version 5.2.9 · JavaScript · Manifest V3**

Turn the extension on or off with the switch in its toolbar popup. Off adds nothing to pages and shows **OFF** on the icon; your data stays. Press **Refresh tabs** to apply the change to open tabs.

[All extensions](../../README.md) · [Privacy policy](../../docs/rank-tracker-privacy.md)

Load this directory with **Load unpacked** in a desktop Chromium browser. No build step is required. Refresh the game page after installation or updates.

## Language

The language button in the top bar switches the popup between English, German, Arabic, Turkish, Russian, Spanish, Portuguese, Polish, French and Italian. The first time, it follows the browser language, or English if that language is not available. Names of saved groups stay as you typed them. Game terms use the wording of Travian: Legends in each language.

## Graph layout

Open **Graph → Filters → Overview → Average rank** to plot the same overall rank shown in **Now**. **Ranks** is the starting group and includes the individual general ranks plus weekly PvE and Robbers. **Time Interval** controls how much history is visible. **Average Over** sets the period used to group readings.

Graph controls wrap within the popup so the full chart and right-hand axis stay visible, including when Reset zoom appears.

## Data behaviour

- Open Rank Tracker from a game tab to check Playtime against the avatar’s visible Beginner’s Protection countdown. The check supports x1, x2, x3, x5 and x10 worlds. Rank Tracker keeps the existing start when the countdown is missing or an optional extension could explain it.
- Weekly tables refresh when the popup opens; the Weekly header shows when they were observed. Background collection handles JSON-backed general statistics.
- Changes and rates account for observed weekly resets; daily bounty resets are handled in History. Absolute charts retain the original period totals.
- While you play another account as its sitter, nothing is recorded. The popup keeps showing your own last statistics. Graphs leave out readings from a sat account that older versions recorded: at least two General ranks far off from the readings before and after. Saved data and backups keep them.
- Average rank uses the seven General ranks (Population, Prod / Hour, Prod So Far, CP / Day, CP So Far, Offensive and Defensive Strength) plus weekly PvE and Robbers. Weekly Attack and Defense are excluded.
- Drag across the graph to compare two points and see the time-weighted average plotted value over that range. Averages keep the plotted units, including /h for raid and PvE counters in Per hour mode.
- History → Production now plots **Fields**, **Fields + raiding**, **Raiding**, and **Raiding (no animals)** in resources per hour. **Fields** shows field production alone. The raid figures use the same trailing hour as **Now**.
- Now → Prod / Hour includes **Fields + raiding**, combining field production and trailing 1-hour raid income per hour. Expand it for **Raids** and **Raids (no animals)**; the latter subtracts animal rewards (160 resources per kill) from weekly raided resources before calculating the trailing 1-hour hourly rate.
- In Per hour mode, raid and PvE counters show the total gained in the trailing 3 hours.
- Cached weekly readings are omitted from new history. Activity during missing observations or unobserved resets cannot be reconstructed.
- Backup imports are validated before writing. Failed writes preserve existing data. Restore is available without a registered server.

