"use strict";

// The shapes of the game's green buttons. Each can be given a color of its own;
// a type without one keeps the game's look. Other button colors never change.
const BUTTON_TYPES = ["round", "text", "framed", "outline"];
const THEME_ATTRIBUTE = "data-theme";

// Rules with the same look share one selector list. :is() takes the specificity
// of its strongest argument, so only group selectors of equal specificity in it.
const THEME_CSS = `
:root {
  /* Base colors */
  --nm-white:      #dcdee6;   /* Brightest */
  --nm-gray:       #cccddb;
  --nm-muted:      #b1b1b1;
  --nm-dim:        #6b7080;
  --nm-dead:       #4e505c;
  --nm-border:     #3a3f4d;
  --nm-elevated:   #2d3240;
  --nm-orbit:      #3b3c41;
  --nm-hover:      #2a3040;
  --nm-card:       #262a33;
  --nm-stripe:     #232730;
  --nm-overlay:    #202331d4;
  --nm-base:       #1e2028;
  --nm-input:      #1a1d24;
  --nm-black:      #000000;   /* Darkest */

  /* Accent colors */
  --nm-green-txt:  #c0d8a0;
  --nm-green:	     #91bf53;
  --nm-link:       #8cc04f;
  --nm-link-bg:    #6fa037;   /* Fill behind active icon buttons */
  --nm-green-hdr:  #313d1e;
  --nm-red:        #e05555;
  --nm-cyan:       #75cbdf;
  --nm-gold:       #ffdda8;

  --nm-hue-purple:    164deg;
}

/* === CORE LAYOUT === */
#content,
#content > div.paper > div > div.paperTop > div > div.separator {
  background-color: var(--nm-base) !important;
  color: var(--nm-white) !important;
}

.roundedCornersBox h4 {
  filter: hue-rotate(var(--nm-hue-purple)) saturate(2) brightness(0.8) contrast(1.3) !important;
}

.alliance-bonuses-overview h4.round {
  filter: brightness(1.3) hue-rotate(157deg) !important;
}

/* Embassy "General information" / "Leave the alliance" headers keep their
   native light-green bar background, so the lightened body text washes out.
   Force black for readability. */
#build.gid18 :is(#info, #leave) > h4.roundV2.details,
#tasks .rewardBonus .rewardInfo h4 {
  color: var(--nm-black) !important;
}

.iconValueBox {
  background-color: var(--nm-white) !important;
}

#tasks .rewardBonus::before,
#tasks .task:not(.placeholder)::before,
#tasks .task:not(.placeholder).group .titleDecoration {
  filter: grayscale(1);
}

.contentV2 .progressBar .bar .filling.primary.green {
  filter: hue-rotate(var(--nm-hue-purple)) saturate(2) brightness(0.91) contrast(1.3);
}

.contentV2 .progressBar .bar {
  --backgroundColorStart: #bd9608 !important;
  --backgroundColorEnd: #ffffff !important;
}

.pagination {
  filter: hue-rotate(var(--nm-hue-purple)) !important;
}

.dialogV1.dialogWrapper .manual.dialog #dialogContent :is(.troopDataWrapper, .troopInfoWrapper),
div#build div.bigUnitSection .unitZoom:focus,
#center #contentOuterContainer .contentContainer,
#content > table > tbody > tr,
#content > table > tbody > tr.hover:hover > td,
:is(#player, #overview) > tbody > tr.hover:hover > td,
tr.hover:hover td {
  background-color: var(--nm-base) !important;
}

#center #contentOuterContainer.contentPage h1.titleInHeader {
  color: #e4e5e7 !important;
  text-shadow: calc(var(--scaleXFactor) * 1px) 0 0 #45453a, calc(var(--scaleXFactor) * 1px) 1px 0 #3d3530,
    0 1px 0 #47321c, calc(var(--scaleXFactor) * -1px) 1px 0 #f5f5f500,
    calc(var(--scaleXFactor) * -1px) 0 0 #58473e00, calc(var(--scaleXFactor) * -1px) -1px 0 #5e463a00,
    0 -1px 0 #574a4300, calc(var(--scaleXFactor) * 1px) -1px 0 #52474200;
}

div#build div.bigUnitSection .unitZoom:hover {
  background-color: var(--nm-card) !important;
}

.dialogV2.dialogWrapper .oneTimeOfferAnnouncement .dialogContents :is(.subtitle, .title),
table thead td,
div.productionBoostSpeechBubble td,
#auctions > div:nth-child(4) > div.bidListWrapper *,
#auctions > div:nth-child(5) > div.soldListWrapper *,
#auctions > div.auctionListWrapper > table *,
#content > table > :is(thead, tbody) > tr > td {
  color: var(--nm-white) !important;
}

#contentOuterContainer .village2 .buildingList {
  top: -59px;
  left: 419px;
}

table :is(td, th) {
  background-color: var(--nm-base);
}

.fluidSpeechBubble :is(.fluidSpeechBubble-bl, .fluidSpeechBubble-br, .fluidSpeechBubble-tl, .fluidSpeechBubble-tr),
div.productionBoostSpeechBubble .speechArrowBack {
  filter: opacity(0);
}

#contentOuterContainer.contentPage {
  background-color: transparent !important;
}

:is(#villages, #heroes) > tbody > tr.hl > td,
#content.statistics table.row_table_data > tbody > tr.hl > td {
  background-color: var(--nm-elevated) !important;
}

:is(.paperTop, .paperBottom) {
  background-image: none !important;
  background-color: var(--nm-base) !important;
  color: var(--nm-white) !important;
}

.contentNavi.subNavi .scrollingContainer .content {
  color: var(--nm-gold) !important;
}

/* === SIDEBAR & TOP BAR === */
.sidebar .sidebarBox .content::before,
.sidebar #sidebarBoxVillageList .content .groupWrapper,
#villageName > form > svg {
  filter: saturate(0.17) brightness(0.95);
}

.sidebar .sidebarBox.toggleable .toggle button svg.toggleArrow .caret {
  stroke: var(--nm-white) !important;
}

.sidebar .sidebarBox.toggleable .toggle button::before {
  background-color: #7e31e4;
  border: 2px solid transparent;
  border-color: #ecc7508a #ffffff96 #ecc7509a;
}

.sidebar #sidebarBoxVillageList .content .villageList .listEntry.group {
  filter: saturate(2.03);
}

/* Color picker popup overflows its entry, but the per-entry filter above makes
   every entry its own stacking context — so later sibling entries paint over
   the palette and swallow its clicks. Lift the entry being edited above them. */
.sidebar #sidebarBoxVillageList .content .villageList .listEntry.group:has(.availableColors) {
  position: relative;
  z-index: 30;
}

#topBarHeroWrapper #topBarHero .heroImageButton::after {
  filter: grayscale(0.7) brightness(1.2);
}

#topBarHeroWrapper #topBarHero::after {
  filter: grayscale(0.8) brightness(1.1);
}

#servertime,
body div#background::before,
#topBar #header.referAFriend::before,
#header #navigation > :is(a, label)::before,
#header #navigation > :is(a, label):hover::before,
#header .currency::before {
  filter: grayscale(1) brightness(0.86);
}

#stockBar :is(.warehouse, .granary) .stockBarButton {
  background-color: var(--nm-dead) !important;
  color: #f7f7f7 !important;
  border-top-color: var(--nm-white) !important;
}

#stockBar :is(.warehouse, .granary)::before {
  background-color: var(--nm-orbit) !important;
}

#stockBar :is(.granary, .warehouse) .capacity i {
  filter: grayscale(0.65) brightness(1.2);
}

#header #navigation > :is(a, label),
#header #navigation > :is(a, label):hover {
  background-image: linear-gradient(to bottom, #fffdfa, #372714);
}

#header #navigation > a:hover::after,
#header #navigation > label:hover {
  filter: hue-rotate(4deg) brightness(1.1) saturate(1.12);
}

#header #navigation > a::after,
#header #navigation > label {
  filter: brightness(1.1) saturate(0.25);
}

/* === NAVIGATION === */
.contentNavi.subNavi {
  background-color: var(--nm-input) !important;
  border-color: var(--nm-border) !important;
}

.tabItem.active {
  background-color: var(--nm-overlay) !important;
  color: var(--nm-gold) !important;
}

.tabItem.normal {
  background-color: var(--nm-base) !important;
  color: var(--nm-gold) !important;
}

#tasks > div > div.taskOverview > div.rewardBonus > div.rewardInfo > h4 {
  color: var(--nm-orbit) !important;
}

#heroV2 > div:nth-child(2) > div.contentNavi.subNavi.tabFavorWrapper > div > div > a:hover,
#tasks > div > div:nth-child(2) > div.contentNavi.subNavi.tabFavorWrapper > div > div > a:hover {
  background-color: var(--nm-hover) !important;
  background-image: none !important;
}

#content:is(.buildMarketBuy, .buildMarketOffer, .buildMarketSendResources) .merchantsInformation:not(.placeholder),
#content.buildRallyPointFarmList .noticeBox,
#content.heroAdventure :is(.videoFeatureBonusBox, .walkingCalculationWrapper),
.dialogWrapper #videoFeature.infoScreen .videoFeatureBonusBox {
  background-color: var(--nm-base) !important;
}

#heroAdventure > table > tbody > tr > td {
  background-color: var(--nm-base) !important;
  color: var(--nm-white) !important;
}

#content.heroAdventure .adventureList th,
.contentV2 h4 {
  color: var(--nm-white) !important;
}

#content.buildMarketSendResources .groupHeader {
  border: none !important;
}

.dialogContainer,
.dialogContainer .dialogContents {
  background-image: none !important;
}

.dialogContainer :is(.content, .featureCollection, .featureContent, .activation, .dialogDragBar) {
  background-color: var(--nm-base) !important;
  background-image: none !important;
}

/* The dark backdrop above must not cover the feature images and icons. */
.dialogContainer :is(.featureImage, [class*="Image"], [class*="Icon"]),
.dialogContainer i {
  background-color: transparent !important;
}

/* === TABLES === */
#content > div.contentNavi.tabNavi > div.container.active > div.content.favor,
#overview > thead > tr > td,
/* Statistics tables — header + alternating rows + elevated sum row.
   Scoped to body.village3 so #production/#troops on dorf1 (village1) aren't affected. */
body.village3 :is(#ressources, #warehouse, #production, #capacity, #culture_points, #troops) > thead > tr > td,
:is(body.village3, body.reports) #overview > thead > tr > td,
#overview.row_table_data > thead > tr > th,
/* Troop statistics subtabs (support/smithy/hospital/training) — same pattern,
   tables here have no id, so scope by the page's #content class */
#content.village3Troops table > thead > tr > :is(td, th) {
  background-color: var(--nm-elevated) !important;
  color: var(--nm-white) !important;
}

#player > tbody,
#troopSendForm > table > tbody > tr > :is(th, td),
body.village3 :is(#ressources, #warehouse, #production, #capacity, #troops) > tbody > tr:nth-child(odd):not(.sum) > td,
:is(body.village3, body.reports) #overview > tbody > tr:nth-child(odd):not(.sum) > td,
body.village3 #culture_points > tbody > tr:nth-child(odd):not(.sum) > td,
/* Alliance reports filter buttons + report tables (table itself is silver, shows through cell gaps) */
:is(.allianceReportFilterButton, .allianceReportOwnFilterButton) {
  background-color: var(--nm-base) !important;
}

#player > :is(thead, tbody) > tr > td,
body.village3 :is(#ressources, #warehouse, #production, #capacity, #culture_points, #troops) > tbody > tr > td,
:is(body.village3, body.reports) #overview > tbody > tr > td,
#content.village3Troops table > tbody > tr > :is(td, th),
#content.village3Troops table > :is(tbody, thead) > tr > :is(td, th) *,
#ressources > tbody > tr > td.vil.fc > span,
#ressources > tbody > tr > td.tra.lc > a,
#ressources > tbody > tr.sum > td.vil > span,
#overview > tbody > tr:nth-child(4) > td.vil.fc > span,
#markAll > span > label {
  color: var(--nm-white) !important;
}

#overview > tbody,
#overview > tbody *,
body.village3 :is(#ressources, #warehouse, #production, #capacity, #culture_points, #troops) a,
:is(body.village3, body.reports) #overview a,
#content.village3Troops table a,
#ressources a,
div.village3 table#overview td.vil.fc,
#overview > tbody > tr > td.sub > div > a {
  color: var(--nm-link) !important;
}

#search_navi > div.searchWrapper,
#player > tbody > tr.hl > td,
#overview > tbody > tr > td:is(.vil.fc, .tra.lc),
#overview > tbody > tr > td:is(.att, .bui, .tro),
body.village3 :is(#ressources, #warehouse, #production, #capacity, #troops) > tbody > tr:nth-child(even):not(.sum) > td,
:is(body.village3, body.reports) #overview > tbody > tr:nth-child(even):not(.sum) > td,
body.village3 #culture_points > tbody > tr:nth-child(even):not(.sum) > td,
body.village3 :is(#ressources, #warehouse, #production, #capacity, #culture_points, #troops) > tbody > tr.sum > td,
:is(body.village3, body.reports) #overview > tbody > tr.sum > td,
.reportFilter:is(.offDef, .unimportant) {
  background-color: var(--nm-elevated) !important;
}

body.alliance :is(#offs, #defs),
#content.village3Troops table > tbody > tr:nth-child(odd):not(.sum) > td {
  background-color: var(--nm-base) !important;
}

#content.village3Troops table > tbody > tr:nth-child(even):not(.sum) > td,
#content.village3Troops table > tbody > tr.sum > td {
  background-color: var(--nm-elevated) !important;
}

/* === FORMS & INPUTS === */
/* Form inputs (scoped to #content to avoid extension conflicts) */
#content input:is([type=date], [type=datetime-local], [type=datetime], [type=email], [type=month], [type=number], [type=tel], [type=url]),
#content input:is([type=password], [type=search], [type=text], [type=time], [type=week]),
#content :is(select, textarea) {
  background-color: var(--nm-elevated) !important;
  color: var(--nm-white) !important;
  border-color: var(--nm-muted) !important;
}

/* Native <select> dropdown options (e.g. catapult target picker in #troopSendForm) */
#content select :is(option, optgroup) {
  background-color: var(--nm-elevated) !important;
  color: var(--nm-white) !important;
}

#content :is(input, select, textarea, button, a):focus-visible {
  outline: 2px solid var(--nm-gold) !important;
  outline-offset: 1px !important;
}

#content table#troops a {
  color: var(--nm-green) !important;
}

.formV2 .switch {
  background-color: var(--nm-base) !important;
  color: var(--nm-white) !important;
  border-color: var(--nm-border) !important;
}

.mapFilter {
  background-color: var(--nm-card) !important;
  color: var(--nm-white) !important;
}

/* === DIALOGS === */
#playerProfile table.villages thead th,
#playerProfile table.villages thead th *,
#playerProfile table.villages tbody td.inhabitants,
#dialogContent > h3,
#dialogContent > div > h3,
/* paymentShopV5 Buy Gold tab: the package selection (.shopWrapper) renders on the
   dark dialog background, so the nm-base (dark) text above is unreadable — force it
   white. Scoped to .shopWrapper so the Advantages tab (.advantagesBonusBox, light
   parchment cards) keeps its dark text. Tabs live outside #paymentWizardContent. */
.dialog.paymentShopV5 #paymentWizardContent .shopWrapper *,
#auctions > div.itemTypeDetailContainer > div.auctionListWrapper *,
tr.slot *,
#rallyPointFarmList > div.villageWrapper > div.dropContainer > div > div.slotsWrapper.formV2 > table > tbody > tr > td,
.targetSelection *,
table#croplist > thead * {
  color: var(--nm-white) !important;
}

/* Details/ranks beside the hero: no cell background, the hero art shows
   through; a dark text shadow keeps the text readable on light art. */
#playerProfile .playerDetails > table > tbody * {
  background-color: transparent !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 4px rgba(0, 0, 0, 0.8);
}

#playerProfile table.villages tbody,
#playerProfile table.villages tbody td {
  background: var(--nm-base) !important;
  color: var(--nm-white) !important;
  border-color: var(--nm-border) !important;
}

/* The game boxes tbody on left/right/bottom only; close the box on top. */
#playerProfile table.villages tbody {
  border-top: 1px solid var(--nm-border) !important;
}

#playerProfile table.villages tbody tr:nth-child(even) td {
  background: var(--nm-stripe) !important;
}

.abort > button {
  filter: grayscale(1) brightness(0.7) !important;
}

#playerProfile table.villages tbody td.name > span {
  color: var(--nm-muted) !important;
}

.dialogContainer .dialogContents {
  background-color: var(--nm-card) !important;
  color: var(--nm-white) !important;
}

#dialogContent > div > div.resourceRowBody > div.resourceInput.formV2 > label > div {
  background-color: var(--nm-elevated) !important;
  color: var(--nm-white) !important;
}

/* The arrow follows the text color, also where the game draws its own dark one */
.dialogContainer select:not(#paymentWizardContent *) {
  color-scheme: dark;
  appearance: auto !important;
  background-image: none !important;
}

.dialogContainer table {
  color: var(--nm-white) !important;
  border-color: var(--nm-dim) !important;
}

.dialogContainer table :is(td, th),
.dialogContainer input,
.dialogContainer select:not(#paymentWizardContent *),
.dialogContainer select:not(#paymentWizardContent *) :is(option, optgroup) {
  background-color: var(--nm-base) !important;
  color: var(--nm-white) !important;
  border-color: var(--nm-dim) !important;
}

#paymentWizardContent *,
.dialog.paymentShopV4 #paymentWizard.prosV2 .contentWrapper * {
  color: var(--nm-base) !important;
}

#paymentWizardContent > div.purchaseStepWrapper > div:nth-child(1) > label:nth-child(8) > div.best.bestSeller > div,
#paymentWizardContent > div.purchaseStepWrapper > div:nth-child(1) > label:nth-child(12) > div.best.bestValue > div {
  color: var(--nm-gold) !important;
}

/* Tab look: page tabs, hero menu, tasks, payment wizard */
.contentNavi.subNavi .scrollingContainer .content a,
#heroV2 > div:nth-child(2) > div.contentNavi.subNavi.tabFavorWrapper > div > div > a,
#tasks > div > div:nth-child(2) > div.contentNavi.subNavi.tabFavorWrapper > div > div > a,
.dialogContainer #paymentWizard .tabItem {
  background-color: var(--nm-base) !important;
  background-image: none !important;
  color: var(--nm-gold) !important;
  box-shadow: 0 -10px 2px -5px rgba(0, 0, 0, .45) inset, 0 20px 10px -5px rgba(0, 0, 0, .2) inset !important;
  border-top: solid 1px #2d1408 !important;
  border-bottom: solid 1px #d7b672 !important;
  border-left: none !important;
  border-right: none !important;
  text-shadow: none !important;
  transition-duration: 150ms !important;
}

.contentNavi.subNavi .scrollingContainer .content a,
#heroV2 > div:nth-child(2) > div.contentNavi.subNavi.tabFavorWrapper > div > div > a,
#tasks > div > div:nth-child(2) > div.contentNavi.subNavi.tabFavorWrapper > div > div > a {
  width: 100% !important;
  height: 42px !important;
  line-height: 42px !important;
  display: inline-block !important;
  text-align: center !important;
  padding: 0 10px !important;
  box-sizing: border-box !important;
  white-space: nowrap !important;
  text-overflow: ellipsis !important;
  overflow: hidden !important;
}

.dialogContainer #paymentWizard .tabItem.active {
  background-color: var(--nm-base) !important;
  background-image: none !important;
  color: var(--nm-gold) !important;
}

.dialogContainer #paymentWizard .content.active::after {
  display: none !important;
}

.dialog:is(.paymentShopV4, .paymentShopV0) .contentNavi .content.active a::before {
  background-image: linear-gradient(rgba(255, 255, 255, 0) 3px, rgba(255, 255, 255, .45) 4px,
    rgba(255, 255, 255, 0) 7px, rgba(255, 255, 255, 0) 27px, #9d6960 50px) !important;
}

.dialogContainer #paymentWizard .tabItem:hover,
.dialogContainer #paymentWizard .content.active .tabItem:hover {
  background-color: var(--nm-hover) !important;
}

#npc {
  margin-bottom: 8px !important;
  border-color: var(--nm-dim) !important;
}

#npc table {
  background-color: var(--nm-elevated) !important;
  border-color: var(--nm-dim) !important;
}

#npc table :is(td, th) {
  background-color: var(--nm-card) !important;
  color: var(--nm-white) !important;
  border-color: var(--nm-dim) !important;
}

thead.includedHeader th,
tfoot :is(td, th) {
  position: relative;
  isolation: isolate;
}

/* When Travian injects a sort/options menu into a header cell, lift the
   cell's own stacking context above siblings (e.g. .expandCollapse) so the
   menu is visible. Isolation stays on, so the cell's ::before backdrop
   continues to mask the beige thead background underneath. */
thead.includedHeader th:has(.contextMenuWrapper),
tfoot :is(td, th):has(.contextMenuWrapper) {
  z-index: 9999;
}

thead.includedHeader th::before,
tfoot :is(td, th)::before {
  content: "";
  position: absolute;
  inset: 0;
  background-color: var(--nm-base);
  z-index: -1;
  pointer-events: none;
}

table.slots.borderGap thead.includedHeader th,
table.slots.borderGap thead.includedHeader th *,
table.slots.borderGap tfoot :is(td, th),
table.slots.borderGap tfoot :is(td, th) * {
  color: var(--nm-white) !important;
  fill: var(--nm-white) !important;
  stroke: var(--nm-white) !important;
}

.buttonSecondary.toggle.brown.active {
  background-color: var(--nm-elevated) !important;
}

.dialogContainer,
body > div.dialogOverlay.enabled.dialogVisible > div > div > div > div,
#auctions > div.itemTypeDetailContainer > div.itemTypeDetailedInformation > div.priceTable > table > tbody * {
  background-color: var(--nm-base) !important;
  color: var(--nm-white) !important;
}

#rallyPointFarmList > div.villageWrapper > div.dropContainer > div > div.farmListHeader > div.dragAndDrop.preventMobileSwipeNavigation {
  stroke: var(--nm-dim) !important;
}

.openContextMenu * {
  background-color: transparent !important;
}

#build > div > div.filterWrapper > div,
div#build table.under_progress tr.next td,
#rallyPointFarmList > div.villageWrapper > div.dropContainer > div > div.slotsWrapper.formV2 > table > tbody > tr,
.farmListWrapper.expanded,
table.troop_details.settle *,
div.a2b table#short_info {
  background-color: var(--nm-base) !important;
}

#npc * {
  background-color: var(--nm-base) !important;
  border-color: var(--nm-dim) !important;
}

div.linklist div.recommendedLinks,
div.a2b .destination {
  background-color: var(--nm-card) !important;
}

/* === BUTTONS === */
/* Green buttons are the game's own. Its colors are repeated only because the
   theme's page-specific id rules would repaint their text and background; the
   never-matching #_#_ outranks those, and :where() keeps every rule at the same
   weight, so a picked color (see buttonRecolorCss) still wins. */
button.textButtonV1:is(.green, #_#_):where(:not(.disabled, :disabled)) {
  color: #f2f2f2 !important;
  background-color: #7cb029 !important;
}

button.textButtonV1:is(.green, #_#_):where(:not(.disabled, :disabled)):where(:hover, :focus) {
  color: #283308 !important;
}

/* Alliance bonuses: Contribute buttons always look active, even when disabled */
#content.allianceBonuses button.textButtonV1.green:is(.disabled, :disabled) {
  color: #f2f2f2 !important;
  background-color: #7cb029 !important;
  background-image: linear-gradient(180deg, #7cb029, #587c1e) !important;
  border: 1px solid #283308 !important;
  box-shadow: inset 2px 0 1px -1px #4b6f19, inset -2px 0 1px -1px #4b6f19,
    inset 0 3px 1px -1px #b5e251, inset 0 -3px 1px -1px rgba(44, 75, 12, 0.6) !important;
  text-shadow: 1px 1px 1px rgba(0, 0, 0, 0.5) !important;
}

#content.allianceBonuses button.textButtonV1.gold:is(.disabled, :disabled) {
  color: #333333 !important;
  background-color: #f8eeb0 !important;
  background-image: linear-gradient(#fdf5cb, #f8eeb0 40%, #f0dc7c 45%, #e6ce64 85%, #caac50) !important;
  border: 1px solid #82631d !important;
  box-shadow: inset 0 0 1px 1px rgba(82, 67, 32, 0.5), inset 0 2px 2px 1px #faf8ec, inset 0 -2px 2px 0 #a08939 !important;
  filter: none !important;
}

#content.allianceBonuses button.textButtonV1.gold:is(.disabled, :disabled):hover {
  color: #333333 !important;
  background-color: #f8eeb0 !important;
  background-image: none !important;
  border: 1px solid #665722 !important;
  box-shadow: inset 0 20px 10px -10px rgba(255, 255, 255, 0.7) !important;
  filter: none !important;
}

/* Purple (video) buttons: the game's shape in deeper shades, as its own glare on
   the dark page. !important also covers its light hover and focus looks. */
button.textButtonV1.purple {
  color: #f2f2f2 !important;
  background-color: #864fa1 !important;
  background-image: linear-gradient(180deg, #864fa1, #5c366c) !important;
  border-color: #200532 !important;
  box-shadow: inset 2px 0 1px -1px #683c7e, inset -3px 0 1px -1px #683c7e,
    inset 0 3px 1px -1px #b070cd, inset 0 -3px 1px -1px rgba(66, 29, 83, 0.6) !important;
}

button.textButtonV1.purple:hover {
  filter: brightness(1.2);
}

button.textButtonV1.purple:is(.disabled, :disabled) {
  color: #c6b6d2 !important;
  background-color: #563f64 !important;
  background-image: none !important;
  border-color: #725681 !important;
  box-shadow: none !important;
  filter: none;
}

.buttonFramed.rectangle.withText.grey > div {
  color: #393939 !important;
}

.textButtonV2.buttonSecondary.rectangle.withIcon.toggle.brown,
.buttonSecondary.toggle.brown.active {
  --fontColor: var(--nm-white);
  color: var(--nm-white) !important;
}

.buttonFramed svg .icon {
  filter: grayscale(1) brightness(1.1) contrast(0.94);
}

#auctions button.textButtonV2.brown {
  color: var(--nm-white) !important;
}

#stickyWrapper {
  background-color: var(--nm-base) !important;
  background-image: none !important;
  border-top: none !important;
  border-bottom: none !important;
}

/* === GAME PAGES === */
:is(.villageInfobox, .buildingList) {
  background-color: var(--nm-overlay) !important;
}

div.village1 .villageInfoWrapper .villageInfobox table thead th,
#contentOuterContainer > div > div.villageInfoWrapper,
.buildingList ul li,
.buildingList > h5,
:is(#build, #rallyPoint, #heroes, #_o-preview-unit, #marketplaceSendResources, #statisticsV2),
#build > div > p > a,
#build > div > h4,
[id^="contract_building"] > div.build_desc > h2,
#build .upgradeBuilding.completed .completedMessage span,
div.messages table#overview th.dat a,
#contract > div.inlineIconList.resourceWrapper,
#build > div.buildingDescription > div.description,
#build > div.upgradeBuilding > div.upgradeButtonsContainer.section2Enabled > div:is(.section1, .section2) > :is(div, span),
#allianceBonusOverview .bonusBox > h4 strong,
div#build.gid16 table.troop_details thead a,
#heroV2 > div:is(:nth-child(7), :nth-child(6)) > div.formV2.heroHideSwitch > label > div.label,
:is(.featureDescription, .auctionsBuy, .auctionsSell, .itemTypeListWrapper, .buildMarketplace, ._r-label),
#heroAdventure > div.videoFeatureBonusBox.adventureDuration.watchReady > div.featureDescription,
.itemTypeListWrapper :is(th, td, span, div, strong),
:is(.videoFeature, .ongoingSellListWrapper, .description) *,
.confirmAuctionFeeDialog #confirmFeeForm label.checkbox > .label,
#auctions > div.groupAndControls > div.listControl > div.controlSection:is(.listLayout, .reload) > button,
#auctions > div.groupAndControls > div.listControl > div.controlSection.reload,
#auctions > div.heroV2.sell > div.sellItems > div.description > h3,
#auctions > div.heroV2.sell > h3,
#auctions > div:nth-child(4) > div.listHeadline > h4,
#auctions > div:nth-child(5) > h4,
/* "Sort by" header text — Travian leaves it green-tinted; force theme white. */
.contextMenu.from.sorting .description,
#createFarmListForm > div.onlyLossesSelection > label > div,
#farmListTargetForm > div.deactivateSlot > label > div,
:is(#createFarmListForm, #farmListTargetForm, #serverProgression, #map_details, #content) > h4,
#tradeRoutes > div.tradeRouteCollection > form > table > thead > tr > th.resources,
#tradeRoutes > div.tradeRouteCollection > div > div,
#tradeRouteEditCreate > div.targetSelector > div.destinationOptions > label > div,
#tradeRouteEditCreate > div:is(.deactivateTradeRoute, .timeSelector) > label > div,
#tradeRouteEditCreate > div.deliveriesSelector > label > div > span,
#dialogContent > h1,
#marketplaceSendResources > div > div > div.groupHeader > div.title,
#marketplaceSendResources > div > div > div.listHeader > div.resources,
#marketplaceSendResources > div > form > div > h3,
#marketplaceSendResources > div > h3,
#marketplaceSendResources > div > div.merchantsInformation > div.available,
._r-unit-item span,
#reportWrapper > div.body > div.role.attacker > table.additionalInformation > tbody > tr > td > div:nth-child(2) > div > div:nth-child(2) > span > span *,
#activate > div > div.selection.selectTribe > div.description.tribeDescription > div.optionDescription.option0.tribe1 > div *,
#activate > div > div.selection.selectTribe > div.description.tribeDescription > div.optionDescription.option0.tribe2 > div *,
#activate > div > div.selection.selectTribe > div.description.tribeDescription > div.optionDescription.option0.tribe3 > div *,
#_r-resource-preview > div._r-preview-header > span:nth-child(1),
#_r-resource-preview > div._r-preview-grid > div:is(:nth-child(1), :nth-child(2), :nth-child(3), :nth-child(4)),
#_r-resource-preview > div._r-preview-grid > div:is(:nth-child(1), :nth-child(2), :nth-child(3)) > span._r-preview-need,
#_r-resource-preview > div._r-preview-grid > div:nth-child(4) > span._r-preview-need,
#marketplaceOffer > div.headerWrapper > h3,
#marketplaceBuy > h3,
#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.coordinateX > div.label,
#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.coordinateY > div.label,
#marketplaceSendResources > div > form > div > div > div.deliveriesSelector > label > div > span,
#statisticsV2 h4,
#serverProgressionTribeDistribution > div > div.legendContainer > div > table > thead > tr > td:nth-child(2),
#statisticsV2 #militaryStrengthRank td.rank > a,
#militaryStrengthRank td.rank > a {
  color: var(--nm-white) !important;
}

#movements > tbody > tr:nth-child(2) > td:nth-child(2) > div.dur_r,
.buildingList > ul > li > div.buildDuration,
#contract > div.upgradeBlocked > div,
#contract > div.upgradeBlocked > div > span._w-nm,
#movements > tbody > tr > td > div,
._r-unit-hint {
  color: var(--nm-muted) !important;
}

#movements span.adventure {
  color: var(--nm-cyan) !important;
}

.upgradeBuilding {
  background-color: var(--nm-stripe) !important;
}

div.round {
  background-color: var(--nm-green-hdr) !important;
  color: var(--nm-white) !important;
}

.buildingWrapper {
  border-bottom-color: var(--nm-border) !important;
}

#expansionTab > h4:is(:nth-child(1), :nth-child(3)),
button.textButtonV1.gold:is(.disabled, :disabled),
#activate > div > div.selection.selectTribe > div.description.tribeDescription *,
#paymentWizardContent > div.contentArea > div > div.purchaseStepWrapper > div.confirmation.billingInformation.specialOffersGoldNotTransferable *,
#militaryStrengthRank > div:nth-child(3) > div > div.legendContainer > div.simpleLegend > table > tbody > tr > td.rank > a > span,
#dailyQuestsRewardScreen > div.rewardWrapper > div.iconValueBoxWrapper > div > span > span {
  color: var(--nm-base) !important;
}

#build_value :is(th, td) {
  background: transparent !important;
}

.subTabs .subTabs_tabs {
  border-bottom: solid 1px var(--nm-base) !important;
}

.subTabs .subTabs_tabs::after,
.subTabs .subTabs_tabs::before {
  background-image: none;
}

/* Sub tabs (Combat Simulator / Travel simulator): native white active tab
   and green inactive tab. Match the dark tab bar above. */
.subTabs .subTabs_tabs > a {
  background-color: var(--nm-base) !important;
  background-image: none !important;
  color: var(--nm-gold) !important;
  border-color: var(--nm-border) !important;
  text-shadow: none !important;
}

.subTabs .subTabs_tabs > a:hover,
button.iconFilter:hover,
#bonusSelection label:hover,
/* Highlighted farm-list target row — replace pale-green with theme grey */
#content.buildRallyPointFarmList tr.slot.highlighted > td,
.contextMenu.from.sorting a:hover {
  background-color: var(--nm-hover) !important;
}

.subTabs .subTabs_tabs > a.active {
  background-color: var(--nm-elevated) !important;
  color: var(--nm-white) !important;
  border-bottom-color: var(--nm-elevated) !important;
}

/* Icon filter buttons (report type filters etc.): the native sprite paints a
   bright green/yellow face. Dark face; active filters keep a green edge. */
button.iconFilter {
  background-image: none !important;
  background-color: var(--nm-base) !important;
  border: 1px solid var(--nm-border) !important;
  border-radius: 3px !important;
  box-sizing: border-box !important;
}

button.iconFilter.iconFilterActive {
  background-color: var(--nm-green-hdr) !important;
  border-color: var(--nm-link) !important;
}

/* Bonus picker: native lavender label sprite and white round icon frame. */
#bonusSelection label {
  background-image: none !important;
  background-color: var(--nm-base) !important;
  color: var(--nm-gold) !important;
  border: 1px solid var(--nm-border) !important;
  border-radius: 4px !important;
  box-sizing: border-box !important;
  text-shadow: none !important;
}

#bonusSelection label::before,
#bonusSelection label::after {
  display: none !important;
}

#bonusSelection input:checked + label {
  background-color: var(--nm-green-hdr) !important;
  border-color: var(--nm-link) !important;
  color: var(--nm-white) !important;
}

#bonusSelection .bonusButtonRound {
  background-image: none !important;
  background-color: var(--nm-base) !important;
  border: 1px solid var(--nm-border) !important;
  border-radius: 50% !important;
  box-sizing: border-box !important;
}

/* Bonus icons have a baked-in white fill: invert it to dark, keep the green. */
#content img[class^="bonusIcon"] {
  filter: invert(1) hue-rotate(180deg) saturate(1.4) !important;
}

/* Own row in the contributor tables when outside the top 5. */
tr.own.none td {
  background-color: var(--nm-card) !important;
  color: var(--nm-muted) !important;
}

#contributionBox,
#allianceBonusOverview .bonusBox,
#allianceBonusOverview .progressBar .front {
  border-color: var(--nm-border) !important;
}

#allianceBonusOverview .bonusBox > h4 {
  background: linear-gradient(to right, var(--nm-green-hdr), var(--nm-card)) !important;
  color: var(--nm-gray) !important;
}

#contributionBox > h4 {
  background: linear-gradient(to right, var(--nm-green-hdr), var(--nm-card)) !important;
  color: var(--nm-white) !important;
}

#allianceBonusOverview .progressBar .front .back {
  border-color: transparent !important;
}

#allianceBonusOverview .progressBar.inactive .back {
  background-color: var(--nm-dim) !important;
}

/* Alliance bonus bars. Every level marker in the game's sprite sits on an
   opaque white box, so the markers are redrawn as rings on the dark track:
   hollow until reached, then filled with the bar's own state color. */
#allianceBonusOverview .progressBar .levels > div:not(.upgrading) {
  --nm-level-fill: var(--nm-base);
  background: radial-gradient(circle 8px at 50% 50%,
    var(--nm-level-fill) 5px, var(--nm-base) 5.5px 6px,
    var(--nm-dim) 6.5px 7.25px, transparent 8px) !important;
}

#allianceBonusOverview .progressBar .levels > div.reached {
  --nm-level-fill: #99c01a;
}

#allianceBonusOverview .progressBar.complete .levels > div {
  --nm-level-fill: #237590;
}

#allianceBonusOverview .progressBar.inactive .levels > div.reached,
#allianceBonusOverview .progressBar.inactive.complete .levels > div {
  --nm-level-fill: var(--nm-dim);
}

/* The animated "upgrading" gear keeps its GIF: inverting turns the white box
   black, and lighten lets the track show through it. */
#allianceBonusOverview .progressBar .levels > div.upgrading {
  filter: invert(1) hue-rotate(180deg) brightness(1.6);
  mix-blend-mode: lighten;
}

/* Reached-level label: white on light green natively. Completed (blue) and
   inactive (gray) bars keep the game's white text. */
#allianceBonusOverview .progressBar:not(.complete):not(.inactive) .levelIndicator .indicator {
  color: #1a1f08 !important;
}

/* Tripled contribution dialog: the boxes and the arrow image stay light, so
   their text is dark. */
.dialogWrapper :is(.bonus-donation-gold-start-value, .bonus-donation-gold-outcome-value),
.dialogWrapper .bonus-donation-gold-start-value *,
.dialogWrapper .bonus-donation-gold-outcome-value :not(strong) {
  color: #252525 !important;
}

.dialogWrapper[data-context="allianceBonusGold"] .bonus-donation-gold-outcome-value strong {
  color: #a84300 !important;
}

#tradeRouteEditCreate > div.targetSelector > div:nth-child(1) > label > div.label.pinned {
  background-color: var(--nm-card) !important;
  color: var(--nm-white) !important;
}

/* Waterworks "Bonus level" node (Annexed oasis flow diagram) keeps its
   native near-white background while the theme lightens the text, leaving
   a glaring white box. Match it to the dark surface. */
.bonusLevelInformation,
.bonusLevelInformation .levelAbove,
div.a2b table#troops td,
:is(#contributionBox, #distance),
div.a2b table#troops,
#combatSimulatorForm > div.role:is(.attacker, .defender),
#combatSimulatorForm > div.role:is(.attacker, .defender, .reinforcement) > div.content,
#combatSimulator .results .combatStatistics .additionalRewards,
#combatSimulator .results .result,
#content.heroV2Attributes .attributeBox::before,
table.itemType td,
.headline::before,
body > div.dialogOverlay.allowMobileSidebars.dialogVisible > div > div > div > div > form > div:is(.title, .dialogDragBar),
#content.buildMarketSendResources .groupHeader::before,
#marketplaceSendResources > div > div > div.listHeader,
#marketplaceSendResources > div > div.merchantsInformation,
div.reports #reportWrapper .tradeReport #trade,
div.cropfinder div.inputWrapper,
#marketplaceSendResources > div > div:nth-child(4) > div.listFooter,
.exchangeOfficeDialog #dialogContent #exchangeOffice .valueInput,
#oasis1InstantTabs > div.contentNavi.tabNavi > div.container.normal > div.content,
#mapContainer::before,
td:is(.sel, .subject, .send, .dat),
#reportWrapper .iconButton:not(.disabled)::before,
#reportWrapper button.icon:not(.disabled)::before,
#reportWrapper button.icon:not(.disabled),
#dailyQuests #dailyQuestsRewardScreen .rewardWrapper::before {
  background-color: var(--nm-base) !important;
}

#combatSimulator .tribeSelection.reinforcement,
#combatSimulator > div.results > div.result.attack > div.content.preventMobileSwipeNavigation > table > tbody > tr.troopsResult,
#combatSimulator > div.results > div.result.defence > div.content.preventMobileSwipeNavigation > table > tbody > tr.troopsResult {
  background-color: var(--nm-base) !important;
  border-color: var(--nm-border) !important;
}

#build div.action,
#build div.action .innerTroopWrapper,
#nonFavouriteTroops > div.action.troop > div > div.details > div.cta > input,
#resourceSelection > div,
#rallyPointSimulators .subTabs,
:is(#bonusBox0, #bonusBox1, #bonusBox2, #bonusBox3, #tileDetails, #village_info, #distribution, #troop_info),
/* Build-form info row — Travian paints it white; match the dark theme */
#build > div > form > table > tbody.infos,
#build > div > form > table > tbody.infos > tr > :is(th, td),
#combatSimulator .results .combatStatistics table,
#combatSimulator > div.results > div.combatStatistics > table > tbody > tr:is(:nth-child(1), :nth-child(3)),
#combatSimulator .results .separator .title,
#combatSimulator .results .combatStatistics table tbody tr td,
#auctions > div.groupAndControls > div.formV2.buyViewSwitch > label > div.label,
#content.buildRallyPointFarmList .villageWrapper .farmListWrapper .farmListHeader::before,
#createFarmListForm > label.valid:is(.input, .select) > div.label.pinned,
#farmListTargetForm > div.listSelector > label > div.label.pinned,
#farmListTargetForm > div.targetSelection > div.inputWrapper > label.input.search > div,
#farmListTargetForm > div.targetSelection > div.inputWrapper > label.input.coordinateX.withCustomValidationRenderElement.valid > div.label.pinned,
#farmListTargetForm > div.targetSelection > div.inputWrapper > label.input.coordinateY.withCustomValidationRenderElement.valid > div.label.pinned,
#tradeRoutes > div.tradeRouteCollection > form > table > tbody *,
:is(#top10_offs, #top10_defs, #top10_raiders) > tbody > tr > td,
#marketplaceOffer > div.merchantsInformation,
div.reports #reportWrapper .animalReport *,
#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.search > div,
#reportWrapper > div.body > div.role:is(.defender, .attacker) > table > tbody > tr > th,
#reportWrapper > div.body > div.combatStatistics > table > thead > tr > th,
#reportWrapper > div.body > div.combatStatistics > table > tbody > tr > :is(th, td),
#reportWrapper > div.body > div:is(.combatStatistics, .role) > table,
#reportWrapper > div.body > div.role,
#reportWrapper > div.body > div.role > div.troopHeadline,
#reportWrapper > div.body > div > div > div.participants,
#reportWrapper > div.body > div > table:is(.supportTroops, .additionalInformation) {
  background-color: var(--nm-base) !important;
  color: var(--nm-white) !important;
}

.heroItemV1.notClickable {
  cursor: default !important;
}

#heroV2 > div:nth-child(4) > div > div.changeProduction .bar {
  --backgroundColorStart: var(--nm-dim);
  --backgroundColorEnd: var(--nm-dim);
}

img.hero_on_adventure {
  filter: invert(1) hue-rotate(0deg) !important;
}

button.icon {
  position: relative;
  background-image: none;
  isolation: isolate;
  background-color: transparent;
  display: inline-grid;
  place-items: center;
}

button.icon::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background-image: var(--nm-icon-btn-img, none);
  background-size: cover;
  filter: grayscale(1) brightness(0.5) opacity(0.5);
  pointer-events: none;
}

/* Farm-list sort context menu: bring above other UI. */
.contextMenuWrapper {
  z-index: 2000 !important;
}

.contextMenu.from.sorting {
  background-color: var(--nm-card) !important;
  border-color: var(--nm-dim) !important;
}

/* Currently-selected sort option — Travian paints this beige by default.
   The active option is the one whose .sortingArrow is NOT .inactive. */
.contextMenu.from.sorting a:has(.sortingArrow:not(.inactive)) {
  background-color: var(--nm-hover) !important;
  background-image: none !important;
}

/* Total bounty option: Travian's inline sum (Σ) SVG renders at 0x0 with black
   fill, so the icon is invisible. Size it to match sibling <i> icons (16x16)
   and color the path with the theme white. */
.contextMenu.from.sorting a.totalBounty > svg:not(.sortingArrow) {
  width: 16px !important;
  height: 16px !important;
  display: block !important;
}

.contextMenu.from.sorting a.totalBounty > svg:not(.sortingArrow) path,
.recharts-layer text,
.recharts-text {
  fill: var(--nm-white) !important;
}

.formV2 label:is(.checkbox, .input, .radio, .select, .switch, .textarea) input:not([type=checkbox]):not([type=radio]),
.formV2 label:is(.checkbox, .textarea, .input, .radio, .select, .switch) :is(select, textarea) {
  background-color: var(--nm-base) !important;
  color: var(--nm-white) !important;
  border-color: var(--nm-dim) !important;
}

div.alliance .chartHeadline,
:is(._r-cost-header, ._r-buildinfo-row, ._r-cost-val) {
  color: var(--nm-white) !important;
}

#content.buildMarketTradeRoutes .tradeRouteCollection table thead th:is(.departure, .merchants) svg,
#tradeRoutes > div.tradeRouteCollection > div > div.nextDelivery > svg {
  fill: var(--nm-gold) !important;
}

#farmListTargetForm > div.noticeBox.indeterminateTroopsNotice {
  --boxBorderColor: var(--nm-base) !important;
  --boxBackgroundColor: var(--nm-base) !important;
}

#npc_market_button > span {
  color: var(--nm-base) !important;
}

.resourceWrapper.charges .transfer.fillUp {
  background-color: transparent !important;
  border-color: var(--nm-gold) !important;
}

#marketplaceOffer > div.merchantsInformation > div.available > span {
  background-color: var(--nm-base) !important;
  color: var(--nm-muted) !important;
}

._r-highlight,
#_r-resource-preview > div._r-preview-header > span._r-preview-total._r-ok,
#tileDetails > h1 > span {
  color: var(--nm-green) !important;
}

#combatSimulator .results .combatStatistics table thead th,
#combatSimulator .results .combatStatistics table tbody tr:nth-child(2n) :is(th, td),
#heroV2 > div:nth-child(4) > div > div.changeProduction > div.resource > span,
#_r-resource-preview > div._r-preview-warn,
#_r-can-_r-preview-warn > div,
#culture_points > thead > tr > td,
#culture_points > tbody > tr:is(.sum, .hl) > td,
div.village3 table#troops :is(th, td),
div.village3 table:is(.under_progress, .vil_troops) :is(td, th),
div.village3 table#troops th.villageName,
#build > div > table > :is(thead, tbody) > tr > :is(td, th),
#build > div > table.troop_details:is(.outRaid, .inReturn) > tbody > tr > th {
  background-color: var(--nm-elevated) !important;
  color: var(--nm-white) !important;
}

#marketplaceBuy > div.merchantsInformation,
#overview > thead > tr > th,
#inbox-size-table > thead > tr > td,
#reportsForm > div.reportFilter,
#overview > tbody > tr > td,
#reportWrapper > div.header,
#reportWrapper > div.body > div > table > tbody:is(.infos, .goods) > tr > th {
  background-color: var(--nm-base) !important;
  color: var(--nm-white) !important;
}

#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.search > input[type=text],
#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.search > div.results,
#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.coordinateX > input[type=text],
#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.coordinateY > input[type=text] {
  background-color: var(--nm-base) !important;
  color: var(--nm-white) !important;
  border-color: var(--nm-muted) !important;
}

#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.search > div.label,
#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.coordinateX.withCustomValidationRenderElement.valid > div.label.pinned,
#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.coordinateY.withCustomValidationRenderElement.valid > div.label.pinned {
  color: var(--nm-white) !important;
  background-color: transparent !important;
}

/* Pinned (floating) state of search-input label — white pill with base text.
   Also fires on :focus-within because Travian doesn't add .pinned for empty-but-focused. */
#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.search > div.label.pinned,
#marketplaceSendResources > div > form > div > div > div.targetSelection > div.inputWrapper > label.input.search:focus-within > div.label {
  color: var(--nm-base) !important;
  background-color: var(--nm-white) !important;
}

#build > div > form > div.destination > table:nth-child(2) > tbody > tr > td,
#build > div > form > div.destination > table:nth-child(1) > tbody > tr > td:is(:nth-child(1), .compactInput),
table.itemType td.heroItemImage,
.simpleLegend {
  background-color: var(--nm-card) !important;
}

a.iconButton {
  background-color: var(--nm-card) !important;
  border-color: var(--nm-border) !important;
}

a.iconButton.active {
  background-color: var(--nm-link-bg) !important;
}

:is(.statisticsGeneral, .statistics) h4 {
  background-color: var(--nm-green-hdr) !important;
}

/* Amount row edges: the notch above takes the dialog's color, the one below the
   row's own; both are cream and tan natively. */
.exchangeOfficeDialog #dialogContent #exchangeOffice .valueInput > svg path:first-child {
  stroke: var(--nm-border) !important;
}

.exchangeOfficeDialog #dialogContent #exchangeOffice .valueInput > svg:first-child path:last-child {
  fill: var(--nm-card) !important;
}

.exchangeOfficeDialog #dialogContent #exchangeOffice .valueInput > svg:last-child path:last-child {
  fill: var(--nm-base) !important;
}

/* Exchange office Current/New preview: the generic dialog table rule paints
   every cell as a separate dark block; keep the preview transparent. */
.exchangeOfficeDialog #exchangeOffice table.preview :is(td, th),
div#build table#build_value :is(td, th) {
  background-color: transparent !important;
}

/* Conditions box: light grey by default; met conditions inherit near-white
   text and vanish on it. */
#content.optionsVacation .conditionsWrapper {
  background-color: var(--nm-card) !important;
  border: 1px solid var(--nm-border) !important;
}

#content.optionsVacation .conditionsWrapper li {
  color: var(--nm-green-txt) !important;
}

#content.optionsVacation .conditionsWrapper li.alert {
  color: var(--nm-red) !important;
}

:is(#top10_offs, #top10_defs, #top10_raiders) > tbody a,
:is(.playerProfileOverview, .tlw-oasis-sum),
#crud-raidlist-button > span {
  color: var(--nm-white) !important;
}

#villageInstantTabs > div.contentNavi.tabNavi {
  filter: grayscale(1) contrast(1.18);
}

table.top5 > tbody > tr.hl > td,
table.itemType th,
button.active[class*="listLayout"],
#oasis1InstantTabs > div.contentNavi.tabNavi > div:nth-child(1) > div.content,
#reportWrapper > div.body > div.combatStatistics > table > tbody > tr:nth-child(2n) > :is(th, td) {
  background-color: var(--nm-elevated) !important;
}

div table#warehouse thead td,
#warehouse > tbody > tr > td,
:is(#production, #capacity) > thead > tr > td,
:is(#production, #capacity) > tbody > tr:is(.hl, .sum) > td {
  color: var(--nm-white) !important;
  background-color: var(--nm-elevated) !important;
}

#mapContainer .ruler:is(.x, .y),
#overview > tbody > tr > td.sub.newMessage,
#overview > tbody > tr > td.sub {
  background-color: var(--nm-base) !important;
}

div.reports table#overview td.sub .messageStatusUnread {
  filter: contrast(1.27) brightness(0.83) saturate(1.85);
}

div.reports table#overview td.sub .messageStatusRead {
  filter: hue-rotate(157deg) contrast(1.1) brightness(0.67) saturate(1.2);
}

#overview > tbody > tr > td.tra.lc > a {
  color: var(--nm-gray) !important;
}

#overview > tbody > tr > td.vil.fc > a,
td.vil.fc {
  color: var(--nm-link) !important;
}

#_o-troop-hero {
  background-color: var(--nm-white) !important;
}

#inbox-size-table,
.progressBar .bar {
  background-color: var(--nm-border) !important;
}

i[class*="carry"] {
  filter: brightness(0.65) contrast(2.5);
}

#reportWrapper .iconButton:not(.disabled)::after,
#reportWrapper button.icon:not(.disabled)::after {
  filter: brightness(0.5) contrast(1.9) !important;
}

#reportWrapper button.icon i,
#reportWrapper .iconButton i {
  filter: brightness(1.04) contrast(1.1) !important;
}

i.troopDead_small {
  filter: brightness(1.499) contrast(2.5) !important;
}

#build .upgradeBuilding {
  border: solid 1px var(--nm-white) !important;
}

#expansionSettlements > div,
h4.round {
  background-color: var(--nm-elevated) !important;
  border-color: var(--nm-white) !important;
  color: var(--nm-white) !important;
}

#build .buildingDescription .headline {
  filter: grayscale(1) brightness(0.86);
}

.dialogContents::before {
  filter: grayscale(0.7) brightness(1.2) !important;
}

:is(.dialogContents, .boxTitle, .expansionSlotInfo)::after,
.content::before,
#contentOuterContainer::before,
#contentOuterContainer::after {
  filter: grayscale(0.7) brightness(1.2);
}

.quests .dailyQuest,
.quests .dailyQuest::before,
.rewardWrapper::before {
  background-color: var(--nm-base) !important;
  background-image: none !important;
}

.quests .dailyQuest .titleDecoration,
.quests .dailyQuest .titleDecoration::before,
.quests .dailyQuest .titleDecoration::after,
.quests .dailyQuest .tasks > div,
#dailyQuestsRewardScreen > div.rewardWrapper > div.titleDecoration::before,
#dailyQuestsRewardScreen > div.rewardWrapper > div.titleDecoration::after {
  background-color: var(--nm-elevated) !important;
  background-image: none !important;
}

.quests .dailyQuest .questAchievedPoints,
.quests .dailyQuest .questAchievedPoints .points,
.quests .dailyQuest .questAchievedPoints::before,
.quests .dailyQuest .questAchievedPoints::after {
  background-color: transparent !important;
  background-image: none !important;
}

#dailyQuests .dailyQuest .tasks > div.completed,
#dailyQuests .dailyQuest .tasks > div.completed::before {
  border-color: var(--nm-gold) !important;
  background-color: var(--nm-green-hdr) !important;
}

#dailyQuests .dailyQuest .tasks > div .laurelIcon use,
#dailyQuests .dailyQuest .tasks > div span {
  fill: var(--nm-white) !important;
  color: var(--nm-white) !important;
}

/* === OTHER EXTENSIONS (Rally Helper, AutoMerchant) === */
._r-panel,
._r-info-block.warn,
div.cropBalanceContainer .balanceTroops {
  background-color: var(--nm-base) !important;
}

#_rh-summary > div:nth-child(1) {
  color: var(--nm-link) !important;
}

#_rh-summary > div:nth-child(2),
#_r-troop-body > div,
._ov-t,
#overview > tbody > tr > td.vil.fc > span,
#productionOverview > div > div > div > div.productionPerHour > h4,
#productionOverview > div > div > div.total.productionContainer > div.productionPerHourTotal > h4 {
  color: var(--nm-white) !important;
}

#_rh-summary > div._r-resource.partial > span._r-resource-name,
#_rh-summary > div._r-resource.partial,
._r-unit-item.active,
:is(#_r-unit-list, #_r-can-build) > div,
#_r-troop-cost > div._r-cost-grid > div {
  background-color: var(--nm-elevated) !important;
  color: var(--nm-white) !important;
}

:is(#_rh-ui, #_r-tribe-select, #_r-server-type, #_r-troop-body) {
  background-color: var(--nm-base) !important;
  color: var(--nm-white) !important;
}

#_rh-ui > div > div._r-tabs > button {
  background-color: var(--nm-card) !important;
  color: var(--nm-gold) !important;
  box-shadow: 0 -10px 2px -5px rgba(0, 0, 0, .45) inset, 0 20px 10px -5px rgba(0, 0, 0, .2) inset !important;
  border-top: solid 1px #2d1408 !important;
  border-bottom: solid 1px #d7b672 !important;
}

#_rh-ui > div > div._r-tabs > button._r-tab.active {
  background-color: var(--nm-elevated) !important;
  color: var(--nm-gold) !important;
}

/* Reduced motion: drop the tab/link transitions set above */
@media (prefers-reduced-motion: reduce) {
  .contentNavi.subNavi .scrollingContainer .content a,
  #heroV2 > div:nth-child(2) > div.contentNavi.subNavi.tabFavorWrapper > div > div > a,
  #tasks > div > div:nth-child(2) > div.contentNavi.subNavi.tabFavorWrapper > div > div > a,
  .dialogContainer #paymentWizard .tabItem {
    transition: none !important;
  }
}
`;

let themeObserver = null; // watches <html> for a (new) <body>
let bodyObserver = null; // watches <body>'s data-theme
// The game's own data-theme before Dark Mode overrode it; restored when
// Dark Mode is switched off, so the player's in-game choice survives.
let originalTheme;
let nightAssetsEnabled;

// Injected <style> elements are tracked by reference, not by id, so the page
// has no extension-named element id to look up.
let themeStyle = null; // main theme, static CSS
let buttonStyle = null; // opt-in button recolor, static CSS
let varsStyle = null; // runtime CSS variables (button colors, gpack asset URL)
let loadGuardStyle = null;
let pickStyle = null; // outline and cursor while choosing a button

// Small button background, relative to the game's gpack folder.
const ICON_BUTTON_IMG = "img_ltr/legacy/components/button/buttonSmall.png";

// Buttons the player colored one by one: { name, kind, selector, color, on }.
const validCustomButtons = (raw) =>
	(Array.isArray(raw) ? raw : []).filter(
		(b) => isHexColor(b?.color) && typeof b.selector === "string" && (b.kind === "plain" || BUTTON_TYPES.includes(b.kind)),
	);

// Picked colors by button type. Anything that isn't a #rrggbb color would
// silently break the oklch() button styles, so that type stays native.
const isHexColor = (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
const validButtonColors = (raw) =>
	Object.fromEntries(BUTTON_TYPES.filter((type) => isHexColor(raw?.[type])).map((type) => [type, raw[type]]));

function addStyle(cssText) {
	const style = document.createElement("style");
	style.textContent = cssText;
	(document.head || document.documentElement).appendChild(style);
	return style;
}

// The game's asset base (".../gpack/<version>/"), read from its own <link> or
// <script> tags, so asset requests match the version the game itself loads.
// Null until those tags are parsed.
function gpackBase() {
	const asset = document.querySelector('link[href*="/gpack/"], script[src*="/gpack/"]');
	return (asset?.href || asset?.src || "").match(/^(.*\/gpack\/[^/]+\/)/)?.[1] ?? null;
}

// Rewrites the runtime variables while Dark Mode is on.
function updateRuntimeVars() {
	if (!themeStyle) return;
	const decls = Object.entries(buttonColors).map(([type, color]) => `--nm-btn-${type}: ${color};`);
	customButtons.forEach((button, i) => decls.push(`--nm-btn-c${i}: ${button.color};`));
	const base = gpackBase();
	if (base) {
		const url = (base + ICON_BUTTON_IMG).replace(/["\\\r\n]/g, "");
		decls.push(`--nm-icon-btn-img: url("${url}");`);
	}
	varsStyle ??= addStyle("");
	varsStyle.textContent = `:root { ${decls.join(" ")} }`;
}

// Injected at document_start, the styles land before <head> exists, so the
// game's stylesheets come later in the cascade and win every tie on rules
// without !important. Once <head> is parsed (when <body> appears, before it
// paints, and again at DOMContentLoaded), move them to its end.
function moveStylesToHeadEnd() {
	const head = document.head;
	if (!head) return;
	for (const style of [themeStyle, buttonStyle, varsStyle]) {
		if (style?.parentNode && (style.parentNode !== head || style.nextElementSibling)) {
			head.appendChild(style);
		}
	}
}

// chrome.storage is async, so the picked button colors would land after
// first paint and the native ones would flash. A copy kept in the site's
// localStorage is read synchronously at document_start instead.
const BUTTON_CACHE_KEY = "nmBtnColor";

function readCachedButtons() {
	try {
		return JSON.parse(localStorage.getItem(BUTTON_CACHE_KEY)) ?? {};
	} catch {
		return {};
	}
}

function cacheButtonColors() {
	const custom = customButtons.length ? customButtons : undefined;
	try {
		if (custom || Object.keys(buttonColors).length) {
			localStorage.setItem(BUTTON_CACHE_KEY, JSON.stringify({ ...buttonColors, custom }));
		} else localStorage.removeItem(BUTTON_CACHE_KEY);
	} catch {
		// Storage blocked: the colors still apply once chrome.storage answers.
	}
}

// While the page loads, the game's stylesheets and scripts keep restyling
// elements the theme already colors, and every transition animates that change
// as a visible flicker. Transitions stay off until the page has loaded and
// painted once. The canvas is also dark until then, so the browser's white
// default never shows; it is dropped after load so the game's own body
// background keeps filling the window.
const LOAD_GUARD_CSS = `
*, *::before, *::after { transition: none !important; }
html { background-color: #1e2028; }`;

function guardLoadTransitions() {
	if (document.readyState === "complete") return;
	loadGuardStyle = addStyle(LOAD_GUARD_CSS);
	const release = () =>
		requestAnimationFrame(() =>
			requestAnimationFrame(() => {
				loadGuardStyle?.remove();
				loadGuardStyle = null;
			}),
		);
	window.addEventListener("load", release, { once: true });
}

function applyGameTheme() {
	const theme = nightAssetsEnabled === false ? "default" : "night";
	const body = document.body;
	if (body && body.getAttribute(THEME_ATTRIBUTE) !== theme) body.setAttribute(THEME_ATTRIBUTE, theme);
}

/**
 * Keeps the game's own artwork theme in sync. <body>'s data-theme attribute
 * is watched, and <html>'s direct children too (cheap: only they are
 * observed), so a <body> that appears after document_start, or replaces the
 * old one, is enforced as well.
 */
function startThemeObserver() {
	let watched = null;
	const enforce = () => {
		const body = document.body;
		if (!body) return;
		if (watched !== body) {
			watched = body;
			moveStylesToHeadEnd();
			if (originalTheme === undefined) originalTheme = body.getAttribute(THEME_ATTRIBUTE);
			bodyObserver?.disconnect();
			bodyObserver = new MutationObserver(enforce);
			bodyObserver.observe(body, { attributeFilter: [THEME_ATTRIBUTE] });
		}
		applyGameTheme();
	};
	themeObserver = new MutationObserver(enforce);
	themeObserver.observe(document.documentElement, { childList: true });
	enforce();
}

function setNightMode(isEnabled) {
	if (isEnabled) {
		if (!themeStyle) guardLoadTransitions();
		themeStyle ??= addStyle(THEME_CSS);
		applyButtonColors();
		if (!themeObserver) startThemeObserver();
		return;
	}
	stopPicking();
	themeObserver?.disconnect();
	bodyObserver?.disconnect();
	themeObserver = bodyObserver = null;
	// Only restore a theme this script captured (and therefore overrode).
	if (originalTheme !== undefined) {
		document.body?.setAttribute(THEME_ATTRIBUTE, originalTheme ?? "default");
		originalTheme = undefined;
	}
	for (const style of [themeStyle, buttonStyle, varsStyle, loadGuardStyle]) style?.remove();
	themeStyle = buttonStyle = varsStyle = loadGuardStyle = null;
}

const GREEN_BUTTONS = {
	round: ".buttonFramed.round.green",
	text: "button.textButtonV1:is(.green, #_#_)",
	framed: ".buttonFramed.rectangle.green",
	outline: ".buttonSecondary.green",
};

/**
 * Opt-in recolor of one type of green button, or of the single button that
 * `sel` matches. Lives in its own <style> element
 * so it can be added (custom color picked) or removed (default) independently of
 * the main theme. Every rule repeats the game's own rule for that button and
 * state; only the greens are swapped for the same lightness steps of the picked
 * color.
 * - Text is the game's near-white on dark picks and near-black on light ones.
 * - The never-matching #_#_ outranks the theme's page-specific id rules.
 * - Alliance bonuses' Contribute buttons always look active, even when disabled.
 * - Outline buttons have a cream face, so light picks are darkened on them.
 */
function buttonRecolorCss(type, key = type, sel = GREEN_BUTTONS[type]) {
	const color = `var(--nm-btn-${key})`;
	const rules = {
		round: `
${sel}::before {
  background-color: ${color} !important;
  box-shadow: inset 0 -2px 1px 1px oklch(from ${color} calc(l + 0.14) c h), inset 2px -1px 1px 0 oklch(from ${color} calc(l + 0.07) c h),
    inset -2px -1px 1px 0 oklch(from ${color} calc(l + 0.07) c h), inset 0 2px 1px 1px oklch(from ${color} calc(l + 0.36) calc(c * 0.35) h) !important;
}
${sel}:hover::before {
  background-color: oklch(from ${color} calc(l + 0.09) c h) !important;
  box-shadow: inset 0 -2px 1px 1px oklch(from ${color} calc(l + 0.2) c h), inset 2px -1px 1px 0 oklch(from ${color} calc(l + 0.14) c h),
    inset -2px -1px 1px 0 oklch(from ${color} calc(l + 0.14) c h), inset 0 2px 1px 1px oklch(from ${color} calc(l + 0.38) calc(c * 0.35) h) !important;
}
${sel}:active::before {
  background-color: ${color} !important;
  box-shadow: inset 0 -2px 1px 1px oklch(from ${color} calc(l + 0.23) c h), inset 2px -1px 1px 0 oklch(from ${color} calc(l + 0.23) c h),
    inset -2px -1px 1px 0 oklch(from ${color} calc(l + 0.23) c h), inset 0 2px 1px 1px oklch(from ${color} calc(l + 0.29) calc(c * 0.7) h) !important;
}
${sel}:is(.disabled, :disabled)::before {
  background-color: oklch(from ${color} calc(l + 0.04) calc(c * 0.5) h) !important;
  box-shadow: inset 0 -1px 1px 1px oklch(from ${color} calc(l + 0.2) calc(c * 0.6) h), inset 0 1px 1px 1px oklch(from ${color} calc(l + 0.27) calc(c * 0.35) h) !important;
}`,
		text: `
${sel} {
  color: var(--nm-btn-${key}-text) !important;
  background-color: ${color} !important;
  background-image: linear-gradient(180deg, ${color}, oklch(from ${color} calc(l - 0.15) calc(c * 0.8) h)) !important;
  border: 1px solid oklch(from ${color} calc(l - 0.39) calc(c * 0.5) h) !important;
  box-shadow: inset 2px 0 1px -1px oklch(from ${color} calc(l - 0.2) calc(c * 0.75) h),
    inset -2px 0 1px -1px oklch(from ${color} calc(l - 0.2) calc(c * 0.75) h),
    inset 0 3px 1px -1px oklch(from ${color} calc(l + 0.16) c h),
    inset 0 -3px 1px -1px oklch(from ${color} calc(l - 0.32) calc(c * 0.6) h) !important;
  text-shadow: 1px 1px 1px oklch(from ${color} 0 0 0 / clamp(0, (0.72 - l) * 1000, 0.5)) !important;
  filter: none !important;
}
${sel} > span {
  color: inherit !important;
}
${sel}:hover {
  color: oklch(from ${color} 0.25 calc(c * 0.5) h) !important;
  background-image: none !important;
  border-color: oklch(from ${color} calc(l - 0.23) calc(c * 0.5) h) !important;
  box-shadow: inset 0 20px 25px -10px rgba(255, 255, 255, 0.7) !important;
  text-shadow: none !important;
}
${sel}:active {
  color: var(--nm-btn-${key}-text) !important;
  background-image: linear-gradient(0deg, ${color}, oklch(from ${color} calc(l - 0.15) calc(c * 0.8) h)) !important;
  box-shadow: inset 2px 0 1px -1px oklch(from ${color} calc(l - 0.2) calc(c * 0.75) h), inset -2px 0 1px -1px oklch(from ${color} calc(l - 0.2) calc(c * 0.75) h) !important;
  text-shadow: none !important;
}
${sel}:is(.disabled, :disabled):not(.allianceBonuses *) {
  color: oklch(from var(--nm-btn-${key}-text) l 0 0 / 0.7) !important;
  background-color: oklch(from ${color} calc(l - 0.05) calc(c * 0.6) h) !important;
  background-image: none !important;
  border-color: oklch(from ${color} calc(l + 0.01) calc(c * 0.6) h) !important;
  box-shadow: none !important;
  text-shadow: none !important;
}`,
		framed: `
${sel}::before {
  background-image: linear-gradient(180deg, ${color}, oklch(from ${color} calc(l - 0.09) calc(c * 0.85) h)) !important;
  box-shadow: inset 0 -4px 0 -2px oklch(from ${color} calc(l - 0.18) calc(c * 0.7) h), inset 0 4px 0 -2px oklch(from ${color} calc(l + 0.28) calc(c * 0.9) h),
    inset 0 0 0 1px oklch(from ${color} calc(l + 0.08) calc(c * 1.2) h) !important;
  filter: none !important;
}
${sel}:hover::before {
  background-image: linear-gradient(180deg, oklch(from ${color} calc(l + 0.15) c h), oklch(from ${color} l c h)) !important;
  box-shadow: inset 0 -4px 0 -2px oklch(from ${color} calc(l - 0.06) c h), inset 0 4px 0 -2px oklch(from ${color} calc(l + 0.34) calc(c * 0.75) h),
    inset 0 0 0 1px oklch(from ${color} calc(l + 0.25) c h) !important;
}
${sel}:active::before {
  background-color: oklch(from ${color} calc(l - 0.03) c h) !important;
  background-image: none !important;
  box-shadow: inset 0 -4px 0 -2px oklch(from ${color} calc(l + 0.11) calc(c * 0.9) h), inset 0 4px 0 -2px oklch(from ${color} calc(l - 0.08) calc(c * 0.9) h),
    inset 0 0 0 1px oklch(from ${color} calc(l - 0.06) c h) !important;
}
${sel}:is(.disabled, :disabled)::before {
  background-color: oklch(from ${color} l calc(c * 0.6) h) !important;
  background-image: none !important;
  box-shadow: none !important;
}
${sel}.withText > div {
  color: var(--nm-btn-${key}-text) !important;
}
${sel}.withText:is(.disabled, :disabled) > div {
  color: oklch(from var(--nm-btn-${key}-text) l 0 0 / 0.75) !important;
}`,
		outline: `
${sel}:not(.disabled):not(:disabled) {
  --nm-btn-ink: oklch(from ${color} min(l, 0.52) c h);
  --fontColor: var(--nm-btn-ink) !important;
  --borderColor: var(--nm-btn-ink) !important;
}
${sel}:not(.disabled):not(:disabled):is(:hover, :focus-visible, :active) {
  --fontColor: #fffdf8 !important;
  --backgroundColor: var(--nm-btn-ink) !important;
  --borderColor: #fffdf8 !important;
}`,
		plain: `
${sel} {
  color: var(--nm-btn-${key}-text) !important;
  background: ${color} !important;
}
${sel}:hover {
  filter: brightness(1.15) !important;
}`,
	};
	return `
:root {
  --nm-btn-${key}-text: oklch(from ${color} clamp(0.25, (0.72 - l) * 1000, 0.96) 0 0);
}${rules[type]}`;
}

// Adds, updates or removes the recolor to match the current settings. A color
// change only updates the CSS variables; the stylesheet itself is re-parsed only
// when a type gains or loses its color.
function applyButtonColors() {
	const rules = Object.keys(buttonColors).map((type) => buttonRecolorCss(type));
	// A single button outranks its type and every theme rule.
	customButtons.forEach((button, i) => {
		if (button.on !== false) rules.push(buttonRecolorCss(button.kind, `c${i}`, `:is(${button.selector}, #_#_#_)`));
	});
	const css = themeStyle ? rules.join("") : "";
	if (!css) {
		buttonStyle?.remove();
		buttonStyle = null;
	} else {
		buttonStyle ??= addStyle("");
		if (buttonStyle.textContent !== css) buttonStyle.textContent = css;
	}
	updateRuntimeVars();
}

// The look a button has, or null for something that can't be recolored.
function buttonKind(button) {
	if (button.matches(".buttonFramed.round")) return "round";
	if (button.matches(".buttonFramed.rectangle")) return "framed";
	if (button.matches("button.textButtonV1")) return "text";
	if (button.matches(".buttonSecondary")) return "outline";
	// Without content its icon is the background, which a color would cover.
	return button.childNodes.length ? "plain" : null;
}

// Classes and ids that say what a button is now, not which button it is. Without
// gid and level, a building's button is the same one in every building.
const STATE_CLASS = /^(disabled|active|hover|loading|clicked|selected|highlighted|hide|hidden|expanded|collapsed|new|attention)$|(enabled|blocked)$|^(gid|level|aid)\d|\d{2}/i;
// Class names that only describe the look; what remains names an icon button.
const LOOK_CLASS = /button|^(green|gold|grey|purple|orange|red|brown|round|rectangle|toggle|with\w*)$/i;
const hasStableId = (el) => el.id !== "" && !/\d/.test(el.id);

function selectorStep(el) {
	const classes = [...el.classList].filter((name) => !STATE_CLASS.test(name)).map((name) => `.${CSS.escape(name)}`);
	if (hasStableId(el)) return `#${CSS.escape(el.id)}${classes.join("")}`;
	const step = el.localName + classes.join("");
	const siblings = [...(el.parentElement?.children ?? [])];
	if (!siblings.some((other) => other !== el && other.matches(step))) return step;
	const position = siblings.filter((other) => other.localName === el.localName).indexOf(el) + 1;
	return `${step}:nth-of-type(${position})`;
}

// Finds the same button again on later pages: its path from the nearest
// ancestor with a lasting id, so a lookalike elsewhere doesn't match.
function buttonSelector(button) {
	let selector = "";
	for (let el = button; el && el !== document.body; el = el.parentElement) {
		selector = selectorStep(el) + (selector && ` > ${selector}`);
		if (hasStableId(el) && document.querySelectorAll(selector).length === 1) break;
	}
	return selector;
}

function buttonAt(event) {
	// Not event.target: disabled buttons don't get every event.
	const button = document.elementFromPoint(event.clientX, event.clientY)?.closest('button, a[class*="utton"]');
	return button && buttonKind(button) ? button : null;
}

// Choosing one button on the page. Until it ends, no press reaches the game, so
// the click that chooses a button never triggers it.
const PICK_EVENTS = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "auxclick", "dblclick", "touchstart", "touchend"];
let pickColor = null;

function startPicking(color) {
	if (!themeStyle || !isHexColor(color)) return;
	stopPicking();
	pickColor = color;
	pickStyle = addStyle("* { cursor: crosshair !important; }");
	for (const type of PICK_EVENTS) window.addEventListener(type, onPickPress, { capture: true, passive: false });
	window.addEventListener("pointermove", onPickMove, true);
	window.addEventListener("keydown", onPickKey, true);
}

function stopPicking() {
	pickStyle?.remove();
	pickStyle = null;
	pickColor = null;
	for (const type of PICK_EVENTS) window.removeEventListener(type, onPickPress, true);
	window.removeEventListener("pointermove", onPickMove, true);
	window.removeEventListener("keydown", onPickKey, true);
}

function onPickMove(event) {
	const button = buttonAt(event);
	const outline = button
		? `:is(${buttonSelector(button)}, #_#_#_) { outline: 3px solid ${pickColor} !important; outline-offset: 2px !important; }`
		: "";
	pickStyle.textContent = `* { cursor: crosshair !important; } ${outline}`;
}

function onPickKey(event) {
	if (event.key !== "Escape") return;
	event.preventDefault();
	event.stopImmediatePropagation();
	stopPicking();
}

let pickedButton = null;
function onPickPress(event) {
	event.preventDefault();
	event.stopImmediatePropagation();
	if (event.type === "pointerdown" && event.button === 0) pickedButton = buttonAt(event);
	if (event.type !== "pointerup" || !pickedButton) return;
	addCustomButton(pickedButton, pickColor);
	pickedButton = null;
	// The click follows pointerup: keep swallowing until it has passed.
	setTimeout(stopPicking, 300);
}

function addCustomButton(button, color) {
	const kind = buttonKind(button);
	const selector = buttonSelector(button);
	const role = [...button.classList].find((name) => !LOOK_CLASS.test(name) && !STATE_CLASS.test(name));
	// \p{Cf}: the game wraps numbers in invisible direction marks.
	const text = button.textContent.replace(/\p{Cf}/gu, "").replace(/\s+/g, " ").trim();
	const label = text || button.title || button.getAttribute("aria-label") || `${role ?? kind} button`;
	const entry = { name: label.slice(0, 40), kind, selector, color, on: true };
	const found = customButtons.findIndex((other) => other.selector === selector);
	const index = found < 0 ? customButtons.length : found;
	customButtons = customButtons.toSpliced(index, 1, entry);
	applyButtonColors();
	cacheButtonColors();
	// editButton: the popup opens on this button next time.
	chrome.storage.local
		.set({ customButtons, editButton: `c${index}` })
		.catch((error) => console.warn("Travian Dark Mode: could not save the button", error));
}

// Storage reads are async, so waiting for them lets the first paint happen
// unthemed. Apply the default synchronously at document_start; the stored
// value corrects it afterwards if it differs.
const cachedButtons = readCachedButtons();
let buttonColors = validButtonColors(cachedButtons);
let customButtons = validCustomButtons(cachedButtons.custom);
setNightMode(true);

// purpleButtonColor: the single color saved before 2.7.38, for every type.
chrome.storage.local.get({ nightMode: true, nightAssets: true, shapeColors: null, customButtons: [], purpleButtonColor: null }).then(
	(result) => {
		nightAssetsEnabled ??= result.nightAssets !== false;
		buttonColors = validButtonColors(
			result.shapeColors ?? Object.fromEntries(BUTTON_TYPES.map((type) => [type, result.purpleButtonColor])),
		);
		customButtons = validCustomButtons(result.customButtons);
		setNightMode(result.nightMode !== false);
		if (themeObserver) applyGameTheme();
		cacheButtonColors();
	},
	// Only a failed read falls back to the default; an error thrown while
	// applying the theme is not masked by a second attempt.
	(error) => {
		console.warn("Travian Dark Mode: could not read settings", error);
		setNightMode(true);
	},
);

// The gpack <link>/<script> tags are usually parsed after document_start. Watch
// the parser only until one appears, so the icon-button image is set before
// those buttons render instead of at DOMContentLoaded.
if (document.readyState === "loading") {
	const gpackObserver = new MutationObserver(() => {
		if (!gpackBase()) return;
		gpackObserver.disconnect();
		updateRuntimeVars();
	});
	if (!gpackBase()) gpackObserver.observe(document.documentElement, { childList: true, subtree: true });
	document.addEventListener(
		"DOMContentLoaded",
		() => {
			gpackObserver.disconnect();
			updateRuntimeVars();
			moveStylesToHeadEnd();
		},
		{ once: true },
	);
}

// Messages from the popup (toggle and/or live color preview).
chrome.runtime.onMessage.addListener((message) => {
	if (message?.pickColor) startPicking(message.pickColor);
	if (message?.buttonColors) {
		buttonColors = validButtonColors(message.buttonColors);
		customButtons = validCustomButtons(message.customButtons);
		applyButtonColors();
	}
	if (typeof message?.nightMode === "boolean") setNightMode(message.nightMode);
});

// Saved changes reach every tab through storage too, including tabs the
// popup's message missed (still loading, or restored from the back/forward cache).
chrome.storage.onChanged?.addListener((changes, area) => {
	if (area !== "local") return;
	if (changes.nightAssets) {
		nightAssetsEnabled = changes.nightAssets.newValue !== false;
		if (themeObserver) applyGameTheme();
	}
	if (changes.shapeColors || changes.customButtons) {
		if (changes.shapeColors) buttonColors = validButtonColors(changes.shapeColors.newValue);
		if (changes.customButtons) customButtons = validCustomButtons(changes.customButtons.newValue);
		applyButtonColors();
		cacheButtonColors();
	}
	const enabled = changes.nightMode?.newValue;
	if (typeof enabled === "boolean") setNightMode(enabled);
});
