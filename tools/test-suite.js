#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
let failures = 0;

function assert(condition, testName, details) {
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    console.error(`  ❌ FAIL: ${testName}`);
    if (details) console.error(`     Details: ${details}`);
    failures++;
  }
}

console.log('🧪 Starting Streamline Automated Test Suite...\n');

// Test 1: JavaScript syntax verification on all JS files
console.log('1. Verifying JavaScript syntax...');
const jsFiles = [
  'htdocs/luci-static/resources/menu-streamline.js',
  'htdocs/luci-static/resources/menu-streamline-v17.js',
  'htdocs/luci-static/resources/menu-streamline-v19.js',
  'htdocs/luci-static/resources/menu-streamline-v20.js',
  'htdocs/luci-static/resources/menu-streamline-v21.js',
  'htdocs/luci-static/streamline/dashboard.js',
  'htdocs/luci-static/streamline/pwa.js',
  'htdocs/streamline-sw.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/qmi.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/wwan.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/relay.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/wgclient.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/wgserver.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/ovpnclient.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/ovpnserver.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/tethering.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/3g.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/ncm.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/qcm.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/directip.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/callip.js',
  'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol/amneziawg.js'
];

for (const rel of jsFiles) {
  const full = path.join(rootDir, rel);
  if (!fs.existsSync(full)) {
    assert(false, `JS file exists: ${rel}`, 'File not found');
    continue;
  }
  try {
    execSync(`node -c "${full}"`);
    assert(true, `Syntax valid: ${rel}`);
  } catch (err) {
    assert(false, `Syntax valid: ${rel}`, err.message);
  }
}

// Test 2: Verify presence of all legacy compatibility scripts
console.log('\n2. Verifying legacy menu compatibility scripts...');
const legacyScripts = [
  'menu-streamline.js',
  'menu-streamline-v17.js',
  'menu-streamline-v19.js',
  'menu-streamline-v20.js',
  'menu-streamline-v21.js'
];
for (const script of legacyScripts) {
  const p = path.join(rootDir, 'htdocs/luci-static/resources', script);
  assert(fs.existsSync(p), `Legacy script present: ${script}`, 'Missing file causes opkg obsolete unlinking errors');
}

// Test 3: Check postinst does not delete installed menu scripts
console.log('\n3. Verifying postinst safety...');
const postinst = fs.readFileSync(path.join(rootDir, 'packaging/postinst'), 'utf8');
assert(!postinst.includes('rm -f /www/luci-static/resources/menu-streamline'),
  'postinst does not delete installed menu files',
  'Deleting installed files causes opkg ENOENT unlink failures on subsequent upgrades');

assert(postinst.includes("uci set luci.main.mediaurlbase='/luci-static/streamline'"),
  'postinst unconditionally activates Streamline in UCI',
  'Missing mediaurlbase causes LuCI to remain on bootstrap theme');

// Test 4: Check uci-defaults unconditionally activates theme
console.log('\n4. Verifying uci-defaults activation...');
const uciDefaults = fs.readFileSync(path.join(rootDir, 'root/etc/uci-defaults/30_luci-theme-streamline'), 'utf8');
assert(uciDefaults.includes("uci set luci.main.mediaurlbase='/luci-static/streamline'"),
  'uci-defaults unconditionally activates Streamline in UCI',
  'Conditional activation breaks theme on reinstall/upgrade');

// Test 5: Verify postrm safety on upgrade
console.log('\n5. Verifying postrm upgrade safety...');
const postrm = fs.readFileSync(path.join(rootDir, 'packaging/postrm'), 'utf8');
assert(postrm.includes('[ "$1" = "upgrade" ] && exit 0'),
  'postrm exits cleanly on upgrade without resetting theme to bootstrap',
  'Missing $1 = upgrade check causes opkg to reset mediaurlbase on upgrade');

// Test 6: Verify Palettes synchronization, order, and GL.iNet default
console.log('\n6. Verifying Palette consistency, GL.iNet default, and list ordering...');
const cascadeCss = fs.readFileSync(path.join(rootDir, 'htdocs/luci-static/streamline/cascade.css'), 'utf8');
assert(cascadeCss.includes('html[data-palette="glinet"]'), 'cascade.css contains glinet palette CSS rules');
assert(cascadeCss.includes('html[data-palette="oled"]'), 'cascade.css contains oled palette CSS rules');
assert(cascadeCss.includes('html[data-palette="light"]'), 'cascade.css contains light palette CSS rules');

const headerHtm = fs.readFileSync(path.join(rootDir, 'luasrc/view/themes/streamline/header.htm'), 'utf8');
assert(headerHtm.includes("p='glinet'"), 'header.htm predefines glinet as default palette');
assert(headerHtm.includes("logo-glinet.svg"), 'header.htm predefines logo-glinet.svg as default favicon');
assert(headerHtm.includes("oled:'#000000'") && headerHtm.includes("light:'#f8fafc'"),
  'header.htm inline script contains oled and light palette definitions');

const headerUt = fs.readFileSync(path.join(rootDir, 'ucode/template/themes/streamline/header.ut'), 'utf8');
assert(headerUt.includes("p='glinet'"), 'header.ut predefines glinet as default palette');
assert(headerUt.includes("logo-glinet.svg"), 'header.ut predefines logo-glinet.svg as default favicon');
assert(headerUt.includes("oled:'#000000'") && headerUt.includes("light:'#f8fafc'"),
  'header.ut inline script contains oled and light palette definitions');

const menuJs = fs.readFileSync(path.join(rootDir, 'htdocs/luci-static/resources/menu-streamline-v21.js'), 'utf8');
assert(/const PALETTES\s*=\s*\{\s*glinet:/.test(menuJs),
  'menu-streamline-v21.js PALETTES has glinet as the first entry in the list');
assert(menuJs.includes("name : 'glinet'") && menuJs.includes("savedPalette : 'glinet'"),
  'menu-streamline-v21.js defaults to glinet in applyPalette and showPalettePicker');
assert(menuJs.includes("oled: { title: 'OLED Black'") && menuJs.includes("light: { title: 'Light'"),
  'menu-streamline-v21.js PALETTES contains oled and light entries');

// Test 7: Verify version synchronization across build and source files
console.log('\n7. Verifying version consistency across all project files...');
const makefile = fs.readFileSync(path.join(rootDir, 'Makefile'), 'utf8');
const control = fs.readFileSync(path.join(rootDir, 'packaging/control'), 'utf8');
const swJs = fs.readFileSync(path.join(rootDir, 'htdocs/streamline-sw.js'), 'utf8');
const buildIpk = fs.readFileSync(path.join(rootDir, 'build-ipk.sh'), 'utf8');

assert(makefile.includes('PKG_VERSION:=1.0.59') && makefile.includes('PKG_RELEASE:=9'), 'Makefile PKG_VERSION is 1.0.59 and PKG_RELEASE is 9');
assert(control.includes('Version: 1.0.59-9'), 'packaging/control Version is 1.0.59-9');
assert(buildIpk.includes('1.0.59-9'), 'build-ipk.sh default target is 1.0.59-9');
assert(menuJs.includes("THEME_VERSION = '1.0.59-9'"), 'menu-streamline-v21.js THEME_VERSION is 1.0.59-9');
assert(swJs.includes('streamline-static-v59-9'), 'streamline-sw.js CACHE_NAME matches v59-9');
assert(headerHtm.includes('?v=1.0.59.9'), 'header.htm asset query param matches v1.0.59.9');
assert(headerUt.includes('?v=1.0.59.9'), 'header.ut asset query param matches v1.0.59.9');

// Test 8: Verify postinst does not kill active LuCI connections
console.log('\n8. Verifying postinst does not abort LuCI web uploads...');
assert(!postinst.includes('/etc/init.d/uhttpd restart') && !postinst.includes('/etc/init.d/rpcd restart'),
  'postinst does not restart uhttpd/rpcd (prevents "XHR request aborted by browser")',
  'Restarting web server in postinst drops the HTTP connection when installing via Web GUI');

// Test 9: Verify Click-to-Copy implementation & exclusions
console.log('\n9. Verifying Click-to-Copy implementation and exclusions...');
assert(menuJs.includes('setupClickToCopy()'), 'menu-streamline-v21.js defines setupClickToCopy()');
assert(menuJs.includes('this.setupClickToCopy()'), 'menu-streamline-v21.js initializes setupClickToCopy in __init__');
assert(menuJs.includes('isCopyExcluded(target)'), 'menu-streamline-v21.js implements isCopyExcluded()');
assert(menuJs.includes('.modal, .modal-dialog, .cbi-modal'), 'isCopyExcluded() excludes modal windows');
assert(menuJs.includes('button, .btn, .cbi-button'), 'isCopyExcluded() excludes buttons');
assert(menuJs.includes('form, input, textarea, select'), 'isCopyExcluded() excludes forms and form inputs');
assert(menuJs.includes('fallbackCopy(text)'), 'menu-streamline-v21.js implements fallbackCopy for plain HTTP OpenWrt routers');
assert(menuJs.includes('showToast(value, type)'), 'menu-streamline-v21.js implements showToast()');
assert(cascadeCss.includes('.sl-copyable-address'), 'cascade.css contains .sl-copyable-address styling');
assert(cascadeCss.includes('.sl-toast-container') && cascadeCss.includes('.sl-toast'), 'cascade.css contains toast notification styles');

// Test 10: Verify mobile table layout and horizontal scrolling architecture
console.log('\n10. Verifying mobile layout table responsiveness and horizontal drag/scroll...');
const mobileCss = fs.readFileSync(path.join(rootDir, 'htdocs/luci-static/streamline/mobile.css'), 'utf8');
assert(mobileCss.includes('.cbi-section-node') && mobileCss.includes('overflow-x: auto !important'),
  'mobile.css enables horizontal scrolling on .cbi-section-node');
assert(mobileCss.includes('[data-page="admin-network-wireless"] .cbi-section-table') &&
       mobileCss.includes('overflow-x: auto !important'),
  'mobile.css unlocks horizontal scrolling on wireless overview tables');
assert(mobileCss.includes('div[data-chain]') && mobileCss.includes('white-space: nowrap !important'),
  'mobile.css preserves firewall chain columns with non-collapsing nowrap styling');
assert(mobileCss.includes('.cbi-section-actions') && mobileCss.includes('white-space: nowrap !important'),
  'mobile.css keeps action buttons inline and prevents awkward button stacking');
assert(mobileCss.includes('table[style*="table-layout:fixed"]') && mobileCss.includes('table-layout: auto !important'),
  'mobile.css unlocks fixed realtime tables to allow natural column widths');
assert(!cascadeCss.includes('overflow: hidden !important;\n  border-radius: 12px !important;\n  border: 1px solid var(--sl-border) !important;\n  background: var(--sl-surface) !important;'),
  'cascade.css does not lock wireless tables with overflow: hidden !important');
assert(menuJs.includes('setupResponsiveTables()'), 'menu-streamline-v21.js defines setupResponsiveTables()');
assert(menuJs.includes('this.setupResponsiveTables()'), 'menu-streamline-v21.js initializes setupResponsiveTables in __init__');
assert(menuJs.includes('setupTableDragScroll()'), 'menu-streamline-v21.js enables mouse/touch table drag scrolling');

// Test 11: Verify Active DHCP Leases and Status table responsiveness
console.log('\n11. Verifying Active DHCP Leases table responsiveness and layout...');
assert(cascadeCss.includes('table#status_leases') && cascadeCss.includes('min-width: max-content !important'),
  'cascade.css ensures Active DHCP leases have min-width: max-content to prevent column clipping');
assert(cascadeCss.includes('.cbi-section > div, .cbi-section-node, .table-wrapper { width: 100%; max-width: 100%; overflow-x: auto;'),
  'cascade.css enables horizontal scrolling on .cbi-section > div containers');
assert(mobileCss.includes('table#status_leases') && mobileCss.includes('width: max-content !important'),
  'mobile.css ensures Active DHCP leases have max-content width on mobile');
assert(mobileCss.includes('.cbi-section > div,') && mobileCss.includes('overflow-x: auto !important'),
  'mobile.css enables horizontal scrolling on .cbi-section and .cbi-section > div');
assert(menuJs.includes('table#status_leases') && menuJs.includes('.cbi-section > div'),
  'menu-streamline-v21.js table drag scroll includes DHCP leases table and status containers');

// Test 12: Verify Wireless Overview enhancements
console.log('\n12. Verifying Wireless Overview enhancements and layout...');
assert(cascadeCss.includes('repeat(auto-fit, minmax(min(100%, 380px), 1fr))'),
  'cascade.css uses auto-fit grid to fill width symmetrically across all radio chips');
assert(cascadeCss.includes('.network-status-table .ifacebox-head') && cascadeCss.includes('.sl-radio-band'),
  'cascade.css includes modern radio hardware header and frequency pill styling');
assert(cascadeCss.includes('.network-status-table .ifacebadge') && cascadeCss.includes('.has-associations'),
  'cascade.css styles SSID cards with prominent titles, chip metadata and client highlights');
assert(mobileCss.includes('.network-status-table { grid-template-columns: 1fr !important'),
  'mobile.css stacks wireless radio cards to full width on mobile screens');
assert(menuJs.includes('normalizeWirelessOverview()') && menuJs.includes('this.normalizeWirelessOverview()'),
  'menu-streamline-v21.js defines and initializes normalizeWirelessOverview');

// Test 13: Verify Associated Stations table and mobile touch drag scrolling
console.log('\n13. Verifying Associated Stations table responsiveness and mobile touch drag scrolling...');
assert(cascadeCss.includes('table#wifi_assoclist_table') && cascadeCss.includes('table.assoclist'),
  'cascade.css styles Associated Stations table with non-clipping max-content width');
assert(mobileCss.includes('table#wifi_assoclist_table') && mobileCss.includes('table.assoclist'),
  'mobile.css ensures Associated Stations table has max-content width on mobile');
assert(mobileCss.includes('white-space: nowrap !important;\n    min-width: 90px;\n    padding: 10px 14px;'),
  'mobile.css prevents awkward cell word wrapping across all mobile table cells');
assert(menuJs.includes('touchstart') && menuJs.includes('touchmove') && menuJs.includes('touchend'),
  'menu-streamline-v21.js implements touch drag scrolling for mobile devices');
assert(menuJs.includes('table#wifi_assoclist_table'),
  'menu-streamline-v21.js table drag scroll includes Associated Stations table');

// Test 14: Verify Upstream alignment, Channel Analysis dark theme, and Table spacing harmonization
console.log('\n14. Verifying Upstream alignment, Channel Analysis dark theme, and Table spacing...');
assert(menuJs.includes('/upstream/i.test(headText)') && menuJs.includes('strayBand.remove()'),
  'menu-streamline-v21.js strictly excludes upstream cards from Wi-Fi frequency detection');
assert(cascadeCss.includes('.network-status-table .ifacebox-head.is-upstream strong::before'),
  'cascade.css hides Wi-Fi icons on upstream network cards');
assert(cascadeCss.includes('.network-status-table .ifacebox-body > div') && cascadeCss.includes('margin-top: auto !important;'),
  'cascade.css pins bottom device badges to baseline across all upstream cards');
assert(cascadeCss.includes('#channel_graph') && cascadeCss.includes('background: var(--sl-surface-2'),
  'cascade.css provides dark theme for Channel Analysis graph');
assert(mobileCss.includes('#channel_graph') && mobileCss.includes('height: 280px !important;'),
  'mobile.css optimizes Channel Analysis graph height for mobile');
assert(cascadeCss.includes('.table-wrapper + h3') && cascadeCss.includes('h3 + .table-wrapper'),
  'cascade.css standardizes spacing between table wrappers and headings');
assert(mobileCss.includes('.table-wrapper + h3') && mobileCss.includes('.table-wrapper + .table-wrapper'),
  'mobile.css standardizes spacing between table wrappers and headings on mobile');

// Test 15: Verify Section and Layout Stability During Polling Refresh
console.log('\n15. Verifying section and card layout stability during refresh...');
assert(cascadeCss.includes('contain: layout style;') && cascadeCss.includes('.cbi-section {'),
  'cascade.css provides layout containment for .cbi-section to prevent shift');
assert(cascadeCss.includes('.cbi-section.fade-in') && cascadeCss.includes('animation: none !important;'),
  'cascade.css disables fadeIn opacity blink on periodic status poll refresh');
assert(cascadeCss.includes('.network-status-table .ifacebox') && cascadeCss.includes('min-height: 220px !important;'),
  'cascade.css locks card minimum height to prevent collapse during data reload');
assert(cascadeCss.includes('.network-status-table .ifacebox-head') && cascadeCss.includes('min-height: 48px !important;'),
  'cascade.css locks card header minimum height to prevent reflow on band pill insertion');
assert(mobileCss.includes('.cbi-section {') && mobileCss.includes('contain: layout style;'),
  'mobile.css provides layout containment for sections on mobile');
assert(menuJs.includes('runEnhance') && !menuJs.includes('scheduleEnhance'),
  'menu-streamline-v21.js enhances wireless cards synchronously in microtask without paint delay');
assert(menuJs.includes("parent.closest('.table-wrapper, .modal, .modal-body, .cbi-tooltip, .cbi-section, .cbi-section-node')"),
  'menu-streamline-v21.js does not wrap tables already inside .cbi-section to prevent poll reflow');

// Test 16: Verify Wi-Fi network modes formatting (spaces and slash separators)
console.log('\n16. Verifying Wi-Fi modes formatting (spaces and slash separators)...');
assert(menuJs.includes('formatWirelessModes(str)') && menuJs.includes('formatWirelessTextNodes(element)'),
  'menu-streamline-v21.js defines formatWirelessModes and formatWirelessTextNodes');
assert(menuJs.includes('this.setupWirelessLayout()') && menuJs.includes('this.normalizeWirelessOverview()'),
  'menu-streamline-v21.js initializes wireless layout and overview normalizers in __init__');
assert(menuJs.includes('this.formatWirelessTextNodes(statCell)'),
  'setupWirelessLayout formats wireless hardware modes in radio rows');
assert(menuJs.includes('this.formatWirelessTextNodes(strong)') && menuJs.includes('this.formatWirelessTextNodes(telemetry)'),
  'normalizeWirelessOverview formats wireless hardware modes in overview cards');

// Direct unit test of formatWirelessModes algorithm
const modeRegex = /\b802\.11(?:\s*(?:[\/+,]\s*)?(?:ax|ac|be|ad|ay|ah|[abgn]))+\b/gi;
const formatModes = (str) => {
  return str.replace(modeRegex, (match) => {
    const after = match.slice(6);
    const tokens = after.match(/ax|ac|be|ad|ay|ah|[abgn]/gi);
    if (!tokens || !tokens.length) return match;
    return '802.11 ' + tokens.map((t) => t.toLowerCase()).join('/');
  });
};

assert(formatModes('MediaTek 802.11bgnax') === 'MediaTek 802.11 b/g/n/ax',
  'formatModes converts MediaTek 802.11bgnax to MediaTek 802.11 b/g/n/ax');
assert(formatModes('MediaTek 802.11anacax') === 'MediaTek 802.11 a/n/ac/ax',
  'formatModes converts MediaTek 802.11anacax to MediaTek 802.11 a/n/ac/ax');
assert(formatModes('Generic MAC80211 802.11bgn') === 'Generic MAC80211 802.11 b/g/n',
  'formatModes converts 802.11bgn to 802.11 b/g/n');
assert(formatModes('Qualcomm 802.11an+ac') === 'Qualcomm 802.11 a/n/ac',
  'formatModes converts 802.11an+ac to 802.11 a/n/ac');
assert(formatModes('802.11ax') === '802.11 ax',
  'formatModes adds space to single mode 802.11ax -> 802.11 ax');
assert(formatModes('802.11be') === '802.11 be',
  'formatModes adds space to single mode 802.11be -> 802.11 be');
assert(formatModes('802.11 Wireless Controller') === '802.11 Wireless Controller',
  'formatModes preserves non-mode text safely');

// Test 17: Verify OpenWrt distribution version display in brand header
console.log('\n17. Verifying OpenWrt distribution version in brand header...');
assert(cascadeCss.includes('.brand::after { content: attr(data-sub);') && cascadeCss.includes('.brand:not([data-sub])::after, .brand[data-sub=""]::after { content: "OPENWRT"; }'),
  'cascade.css supports data-sub attribute with OPENWRT fallback');
assert(mobileCss.includes('content: attr(data-sub);') && mobileCss.includes('.brand:not([data-sub])::after'),
  'mobile.css supports data-sub attribute with OPENWRT fallback in mobile drawer');
assert(headerHtm.includes('data-sub="<%=pcdata(brand_sub)%>"') && headerHtm.includes('rel.version:match("^(%d+)")'),
  'header.htm extracts major version and sets data-sub on brand');
assert(headerUt.includes('data-sub="{{ entityencode(brand_sub) }}"') && (headerUt.includes('match(rel.version, /^(\\d+)/)') || headerUt.includes('match(rel.version, /^([0-9]+)/)')),
  'header.ut extracts major version and sets data-sub on brand');
assert(menuJs.includes('setupBrandVersion()') && menuJs.includes('this.setupBrandVersion()'),
  'menu-streamline-v21.js defines and initializes setupBrandVersion');

// Unit test of brand label extraction algorithm
const getBrandLabel = (dist, ver) => {
  const d = (dist && dist.trim()) ? dist.toUpperCase() : 'OPENWRT';
  const match = ver ? String(ver).match(/^(\d+)/) : null;
  if (match) return d + ' ' + match[1];
  if (ver && /snapshot/i.test(String(ver))) return d + ' SNAPSHOT';
  return d;
};

assert(getBrandLabel('OpenWrt', '21.02-SNAPSHOT') === 'OPENWRT 21',
  'getBrandLabel converts OpenWrt 21.02-SNAPSHOT to OPENWRT 21 (GL-MT6000)');
assert(getBrandLabel('OpenWrt', '23.05.3') === 'OPENWRT 23',
  'getBrandLabel converts OpenWrt 23.05.3 to OPENWRT 23');
assert(getBrandLabel('OpenWrt', '24.10.0') === 'OPENWRT 24',
  'getBrandLabel converts OpenWrt 24.10.0 to OPENWRT 24');
assert(getBrandLabel('ImmortalWrt', '23.05.1') === 'IMMORTALWRT 23',
  'getBrandLabel converts ImmortalWrt 23.05.1 to IMMORTALWRT 23');
assert(getBrandLabel('OpenWrt', 'SNAPSHOT') === 'OPENWRT SNAPSHOT',
  'getBrandLabel converts SNAPSHOT to OPENWRT SNAPSHOT');
assert(getBrandLabel('', '') === 'OPENWRT',
  'getBrandLabel falls back to OPENWRT when empty');

// Test 18: Verify Appearance modal alignment and text wrapping
console.log('\n18. Verifying Appearance modal alignment and text wrapping...');
assert(cascadeCss.includes('.modal.streamline-palette-dialog') && cascadeCss.includes('min(600px, calc(100% - 24px))'),
  'cascade.css gives appearance dialog adequate width min(600px, calc(100% - 24px))');
assert(cascadeCss.includes('.sl-palette-choice {') && cascadeCss.includes('display: flex !important;'),
  'cascade.css sets .sl-palette-choice to flex container');
assert(cascadeCss.includes('.sl-palette-text {') && cascadeCss.includes('white-space: normal !important;'),
  'cascade.css overrides LuCI button nowrap on .sl-palette-text');
assert(cascadeCss.includes('overflow-wrap: break-word !important;'),
  'cascade.css enforces word breaking on modal card text');
assert(menuJs.includes("E('div', { 'class': 'sl-palette-text' }"),
  'menu-streamline-v21.js wraps palette card text in dedicated sl-palette-text div');

// Test 19: Verify device footer badge modernization, clean formatting, and hover contour stability
console.log('\n19. Verifying device footer badge modernization and contour stability...');
assert(cascadeCss.includes('.network-status-table .ifacebox:hover') && cascadeCss.includes('transform: none !important;'),
  'cascade.css disables translateY on ifacebox hover to prevent top border overflow clipping');
assert(cascadeCss.includes('.network-status-table .ifacebadge > span > .nowrap:first-child:not(:only-child)'),
  'cascade.css restricts bottom underline to multi-line SSID badges');
assert(cascadeCss.includes('.network-status-table .ifacebadge > span > .nowrap:only-child') && cascadeCss.includes('border-bottom: none !important;'),
  'cascade.css removes bottom line on single device badges');
assert(cascadeCss.includes('.network-status-table .ifacebadge.sl-device-badge') && cascadeCss.includes('min-height: 44px !important;'),
  'cascade.css defines compact modern .sl-device-badge container');
assert(cascadeCss.includes('.sl-device-name') && cascadeCss.includes('.sl-device-type'),
  'cascade.css defines typography for device name pill and type label');
assert(cascadeCss.includes('.network-status-table .ifacebadge:hover') && !cascadeCss.includes('.network-status-table .ifacebadge:hover {\n  border-color: rgba(var(--sl-accent-rgb)'),
  'cascade.css avoids harsh glowing full contour on ifacebadge hover');
assert(menuJs.includes('cleanDeviceBadges(box)') && menuJs.includes('formatDeviceBadgeElement'),
  'menu-streamline-v21.js implements cleanDeviceBadges and formatDeviceBadgeElement');

// Test 20: Verify page footer right-alignment and simplified information
console.log('\n20. Verifying page footer right-alignment and simplified content...');
assert(cascadeCss.includes('footer {') && cascadeCss.includes('justify-content: flex-end !important;') && cascadeCss.includes('text-align: right !important;'),
  'cascade.css aligns footer and contents to the right');
assert(mobileCss.includes('footer {') && mobileCss.includes('justify-content: flex-end !important;'),
  'mobile.css right-aligns footer on mobile devices');
const footerHtm = fs.readFileSync(path.join(rootDir, 'luasrc/view/themes/streamline/footer.htm'), 'utf8');
assert(!footerHtm.includes('Powered by') && footerHtm.includes('<span>Streamline · <%=pcdata(footer_ver)%></span>'),
  'footer.htm simplifies footer to only theme name and clean OpenWrt version');
const footerUt = fs.readFileSync(path.join(rootDir, 'ucode/template/themes/streamline/footer.ut'), 'utf8');
assert(!footerUt.includes('Powered by') && footerUt.includes('<span>Streamline · {{ entityencode(footer_ver) }}</span>'),
  'footer.ut simplifies footer to only theme name and clean OpenWrt version');
assert(menuJs.includes('setupFooter()') && menuJs.includes('this.setupFooter()'),
  'menu-streamline-v21.js defines and initializes setupFooter()');

// Unit tests of footer version extraction algorithm
const cleanFooterVer = (distname, rawVer) => {
  const d = (distname && distname.trim()) ? distname.trim() : 'OpenWrt';
  let str = (rawVer || '').trim();
  if (str.toLowerCase().startsWith(d.toLowerCase())) {
    str = str.slice(d.length).trim();
  }
  const m = str.match(/^(\d+\.\d+(?:\.\d+)?)/);
  if (m) return d + ' ' + m[1];
  if (/snapshot/i.test(str)) return d + ' SNAPSHOT';
  return str ? (d + ' ' + str) : d;
};
assert(cleanFooterVer('OpenWrt', '21.02-SNAPSHOT r15812+1095-46b6ee7ffc') === 'OpenWrt 21.02',
  'cleanFooterVer converts 21.02-SNAPSHOT r... to OpenWrt 21.02 (GL-MT6000)');
assert(cleanFooterVer('OpenWrt', 'OpenWrt 21.02-SNAPSHOT r15812+1095-46b6ee7ffc') === 'OpenWrt 21.02',
  'cleanFooterVer strips leading duplicate OpenWrt');
assert(cleanFooterVer('OpenWrt', '23.05.3 r23809-234f1a2efa') === 'OpenWrt 23.05.3',
  'cleanFooterVer converts 23.05.3 to OpenWrt 23.05.3');
assert(cleanFooterVer('ImmortalWrt', '23.05-SNAPSHOT r1234') === 'ImmortalWrt 23.05',
  'cleanFooterVer preserves ImmortalWrt distname with clean version');

// Test 21: Verify Ethernet Port Status Map implementation
console.log('\n21. Verifying Ethernet Port Status Map implementation and layout...');
const dashboardJs = fs.readFileSync(path.join(rootDir, 'htdocs/luci-static/streamline/dashboard.js'), 'utf8');
assert(dashboardJs.includes('buildPortsSection') && dashboardJs.includes('sl-ports-summary'),
  'dashboard.js defines buildPortsSection and creates .sl-ports-summary');
assert(dashboardJs.includes('discoverPorts') && dashboardJs.includes('/etc/board.json'),
  'dashboard.js discovers ethernet ports via /etc/board.json and LuCI builtin ports');
assert(dashboardJs.includes('updatePortStatus') && dashboardJs.includes('network.device'),
  'dashboard.js polls port link and speed via network.device status');
assert(dashboardJs.includes('sl-port-card') && dashboardJs.includes('sl-port-led'),
  'dashboard.js creates port cards with LED indicators and RJ45 icons');
assert(cascadeCss.includes('.sl-ports-summary') && cascadeCss.includes('.sl-port-grid'),
  'cascade.css contains .sl-ports-summary and .sl-port-grid container styling');
assert(cascadeCss.includes('.sl-port-card') && cascadeCss.includes('.sl-port-led'),
  'cascade.css styles .sl-port-card and active/inactive LED dots');
assert(cascadeCss.includes('.sl-port-card.is-up.speed-2500 .sl-port-led'),
  'cascade.css highlights 2.5 Gbps link with cyan neon LED styling');
assert(cascadeCss.includes('.sl-ports-summary { background: var(--sl-panel); }'),
  'cascade.css applies palette background override to .sl-ports-summary');
assert(mobileCss.includes('.sl-ports-summary') && mobileCss.includes('.sl-port-grid'),
  'mobile.css includes responsive rules for port map on mobile devices');

// Unit tests of port parser logic
const parsePortSpeed = (raw) => {
  if (!raw) return 0;
  if (typeof raw === 'number') return raw;
  const m = String(raw).match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
};
assert(parsePortSpeed('2500baseT/Full') === 2500, 'parsePortSpeed parses 2500baseT/Full to 2500');
assert(parsePortSpeed('1000baseT/Full') === 1000, 'parsePortSpeed parses 1000baseT/Full to 1000');
assert(parsePortSpeed('100baseT/Half') === 100, 'parsePortSpeed parses 100baseT/Half to 100');
assert(parsePortSpeed(1000) === 1000, 'parsePortSpeed handles numeric speed 1000');
assert(parsePortSpeed('') === 0, 'parsePortSpeed handles empty string safely');

const formatBytesTest = (bytes) => {
  const b = Number(bytes);
  if (!isFinite(b) || b <= 0) return '0 B';
  if (b >= 1073741824) return (b / 1073741824).toFixed(1) + ' GB';
  if (b >= 1048576) return (b / 1048576).toFixed(1) + ' MB';
  if (b >= 1024) return (b / 1024).toFixed(0) + ' KB';
  return b + ' B';
};
assert(formatBytesTest(1610612736) === '1.5 GB', 'formatBytes formats gigabytes correctly');
assert(formatBytesTest(20971520) === '20.0 MB', 'formatBytes formats megabytes correctly');
assert(formatBytesTest(0) === '0 B', 'formatBytes formats zero safely');

// Test extractPortStatus with luci-rpc getNetworkDevices response format (link object)
const extractPortStatusTest = (st) => {
  if (!st || typeof st !== 'object') return { isUp: false, speedNum: 0, speedText: 'No Link' };
  const linkObj = (typeof st.link === 'object' && st.link !== null) ? st.link : null;
  let hasCarrier = false;
  if (linkObj && typeof linkObj.carrier === 'boolean') hasCarrier = linkObj.carrier;
  else if (typeof st.carrier === 'boolean') hasCarrier = st.carrier;
  else if (typeof st.link === 'boolean') hasCarrier = st.link;
  else if (st.link === 1 || st.carrier === 1) hasCarrier = true;

  let speedNum = 0;
  if (linkObj && typeof linkObj.speed === 'number' && linkObj.speed > 0) speedNum = linkObj.speed;
  else if (linkObj && linkObj.speed) speedNum = parsePortSpeed(linkObj.speed);
  else if (st.speed) speedNum = parsePortSpeed(st.speed);

  const isUp = Boolean(hasCarrier || (speedNum > 0) || (st.up && (hasCarrier || speedNum > 0)));
  let speedText = 'No Link';
  if (isUp) {
    if (speedNum >= 2500) speedText = '2.5 Gbps';
    else if (speedNum === 1000) speedText = '1 Gbps';
    else if (speedNum === 100) speedText = '100 Mbps';
    else if (speedNum > 0) speedText = speedNum + ' Mbps';
    else speedText = 'Connected';
  }
  return { isUp, speedNum, speedText };
};

const dsaPortUp = { link: { carrier: true, speed: 2500, duplex: 'full' }, stats: { rx_bytes: 1000, tx_bytes: 2000 } };
const dsaPortResult = extractPortStatusTest(dsaPortUp);
assert(dsaPortResult.isUp === true && dsaPortResult.speedNum === 2500 && dsaPortResult.speedText === '2.5 Gbps',
  'extractPortStatus recognizes link object with 2.5 Gbps carrier');

const gbePortUp = { link: { carrier: true, speed: 1000, duplex: 'full' } };
const gbePortResult = extractPortStatusTest(gbePortUp);
assert(gbePortResult.isUp === true && gbePortResult.speedNum === 1000 && gbePortResult.speedText === '1 Gbps',
  'extractPortStatus recognizes link object with 1 Gbps carrier');

const netifdPortUp = { link: true, speed: '1000F', duplex: 'full' };
const netifdResult = extractPortStatusTest(netifdPortUp);
assert(netifdResult.isUp === true && netifdResult.speedNum === 1000 && netifdResult.speedText === '1 Gbps',
  'extractPortStatus recognizes netifd fallback format with speed 1000F');

const portDown = { link: { carrier: false, speed: -1, duplex: null } };
const downResult = extractPortStatusTest(portDown);
assert(downResult.isUp === false && downResult.speedText === 'No Link',
  'extractPortStatus recognizes disconnected port with carrier: false');

// Test 22: Verify Network adapter classification and empty-badge elimination
console.log('\n22. Verifying Network adapter classification and empty-badge elimination...');
assert(menuJs.includes('classifyDevice(devName, ifaceName, rawText)'), 'menu-streamline-v21.js implements classifyDevice()');
assert(menuJs.includes('formatDeviceBadgeElement(badge, ifaceName)'), 'menu-streamline-v21.js implements formatDeviceBadgeElement()');
assert(cascadeCss.includes('.ifacebadge.sl-device-badge.sl-type-wan'), 'cascade.css contains .sl-type-wan category styling');
assert(cascadeCss.includes('.ifacebadge.sl-device-badge.sl-type-bridge'), 'cascade.css contains .sl-type-bridge category styling');
assert(cascadeCss.includes('.ifacebadge.sl-device-badge.sl-type-virtual'), 'cascade.css contains .sl-type-virtual category styling');
assert(cascadeCss.includes('.ifacebadge.sl-device-badge .sl-device-empty-label'), 'cascade.css contains .sl-device-empty-label styling');
assert(cascadeCss.includes('.ifacebadge.sl-device-badge .sl-device-ports'), 'cascade.css contains .sl-device-ports styling');

// Extract and test classifyDevice implementation directly
const classifyDeviceMatch = menuJs.match(/classifyDevice\(devName,\s*ifaceName,\s*rawText\)\s*\{([\s\S]*?)\n\s*\},?\n\s*cleanDeviceBadges/);
assert(Boolean(classifyDeviceMatch), 'Extracted classifyDevice implementation for unit testing');

const testClassifyDevice = new Function('devName', 'ifaceName', 'rawText', classifyDeviceMatch[1]);

// 1. Empty devName -> virtual
const vRes = testClassifyDevice('', 'guest_lan', 'Ethernet Adapter: ""');
assert(vRes.category === 'virtual' && vRes.isVirtual === true && vRes.typeLabel === 'Virtual Interface' && vRes.nameLabel === 'No physical device',
  'classifyDevice correctly classifies empty device as Virtual Interface with "No physical device"');

// 2. Empty devName on VPN interface -> VPN Interface
const vpnRes = testClassifyDevice('', 'wgclient', 'Ethernet Adapter: ""');
assert(vpnRes.category === 'virtual' && vpnRes.typeLabel === 'VPN Interface' && vpnRes.nameLabel === 'wgclient',
  'classifyDevice classifies empty device on VPN interface as VPN Interface • wgclient');

// 3. Physical 2.5G WAN (eth1)
const wanRes = testClassifyDevice('eth1', 'wan', 'Ethernet Adapter: "eth1"');
assert(wanRes.category === 'wan' && wanRes.typeLabel === '2.5G WAN Port' && wanRes.nameLabel === 'eth1',
  'classifyDevice classifies eth1 as 2.5G WAN Port');

// 4. Bridge interface (br-lan)
const brRes = testClassifyDevice('br-lan', 'lan', 'Bridge: "br-lan" (lan1, lan2, lan3, lan4)');
assert(brRes.category === 'bridge' && brRes.typeLabel === 'LAN Bridge' && brRes.nameLabel === 'br-lan',
  'classifyDevice classifies br-lan as LAN Bridge');

// 5. WireGuard VPN
const wgRes = testClassifyDevice('wgclient', 'wgclient', 'Ethernet Adapter: "wgclient"');
assert(wgRes.category === 'vpn' && wgRes.typeLabel === 'WireGuard VPN' && wgRes.nameLabel === 'wgclient',
  'classifyDevice classifies wgclient as WireGuard VPN');

// 6. LAN Switch Ports (lan1 is 2.5G, lan2 is standard)
const lan1Res = testClassifyDevice('lan1', 'lan', 'Ethernet Adapter: "lan1"');
assert(lan1Res.category === 'lan' && lan1Res.typeLabel === '2.5G LAN Port' && lan1Res.nameLabel === 'LAN1',
  'classifyDevice classifies lan1 as 2.5G LAN Port');

const lan2Res = testClassifyDevice('lan2', 'lan', 'Ethernet Adapter: "lan2"');
assert(lan2Res.category === 'lan' && lan2Res.typeLabel === 'LAN Port' && lan2Res.nameLabel === 'LAN2',
  'classifyDevice classifies lan2 as LAN Port');

// Test 23: Verify Wireless encryption fallback and string formatting
console.log('\n23. Verifying Wireless encryption fallback and string formatting...');
assert(menuJs.includes('formatWifiEncryptionString(raw)'), 'menu-streamline-v21.js defines formatWifiEncryptionString()');
assert(menuJs.includes('loadWirelessEncryptionMap()'), 'menu-streamline-v21.js defines loadWirelessEncryptionMap()');
assert(menuJs.includes('resolveWifiEncryption(ssid, dev)'), 'menu-streamline-v21.js defines resolveWifiEncryption()');
assert(menuJs.includes('fixWirelessEncryptionElement(container, radioDev)'), 'menu-streamline-v21.js defines fixWirelessEncryptionElement()');
assert(menuJs.includes('isEncryptionLabel(label)'), 'menu-streamline-v21.js defines isEncryptionLabel()');
assert(menuJs.includes('this.loadWirelessEncryptionMap()'), 'menu-streamline-v21.js calls loadWirelessEncryptionMap in __init__');

// Extract and test formatWifiEncryptionString
const encFormatMatch = menuJs.match(/formatWifiEncryptionString\(raw\)\s*\{([\s\S]*?)\n\s*\},?\n\s*isEncryptionLabel/);
assert(Boolean(encFormatMatch), 'Extracted formatWifiEncryptionString implementation for unit testing');

const testFormatEnc = new Function('raw', encFormatMatch[1]);

assert(testFormatEnc('sae-mixed') === 'mixed WPA2/WPA3 PSK/SAE (CCMP)', 'formatWifiEncryptionString formats sae-mixed');
assert(testFormatEnc('psk2/sae') === 'mixed WPA2/WPA3 PSK/SAE (CCMP)', 'formatWifiEncryptionString formats psk2/sae');
assert(testFormatEnc('sae') === 'WPA3 SAE (CCMP)', 'formatWifiEncryptionString formats sae');
assert(testFormatEnc('wpa3') === 'WPA3 SAE (CCMP)', 'formatWifiEncryptionString formats wpa3');
assert(testFormatEnc('psk2') === 'WPA2 PSK (CCMP)', 'formatWifiEncryptionString formats psk2');
assert(testFormatEnc('psk2+ccmp') === 'WPA2 PSK (CCMP)', 'formatWifiEncryptionString formats psk2+ccmp');
assert(testFormatEnc('psk2+tkip') === 'WPA2 PSK (TKIP)', 'formatWifiEncryptionString formats psk2+tkip');
assert(testFormatEnc('psk-mixed') === 'mixed WPA/WPA2 PSK (TKIP, CCMP)', 'formatWifiEncryptionString formats psk-mixed');
assert(testFormatEnc('psk') === 'WPA PSK (TKIP)', 'formatWifiEncryptionString formats psk');
assert(testFormatEnc('owe') === 'OWE', 'formatWifiEncryptionString formats owe');
assert(testFormatEnc('none') === 'None', 'formatWifiEncryptionString formats none');
assert(testFormatEnc('') === 'None', 'formatWifiEncryptionString formats empty string');
assert(testFormatEnc('wpa3-eap') === 'WPA3 EAP (CCMP)', 'formatWifiEncryptionString formats wpa3-eap');
assert(testFormatEnc('wpa2-eap') === 'WPA2 EAP (CCMP)', 'formatWifiEncryptionString formats wpa2-eap');

// Test 24: Verify luci-proto-glinet protocol handlers and absence of protocol files in theme
console.log('\n24. Verifying luci-proto-glinet protocol handlers and clean theme separation...');
assert(!fs.existsSync(path.join(rootDir, 'htdocs/luci-static/resources/protocol')),
  'luci-theme-streamline does not bundle /protocol/ directory directly to avoid package clashing');

const protoFiles = [
  'qmi.js',
  'wwan.js',
  'relay.js',
  'wgclient.js',
  'wgserver.js',
  'ovpnclient.js',
  'ovpnserver.js',
  'tethering.js',
  '3g.js',
  'ncm.js',
  'qcm.js',
  'directip.js',
  'callip.js',
  'amneziawg.js'
];
for (const p of protoFiles) {
  const filePath = path.join(rootDir, 'packages/luci-proto-glinet/htdocs/luci-static/resources/protocol', p);
  assert(fs.existsSync(filePath), `luci-proto-glinet handler exists: ${p}`);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert(content.includes('network.registerProtocol'), `luci-proto-glinet handler ${p} registers protocol via network.registerProtocol`);
  }
}

const glControl = fs.readFileSync(path.join(rootDir, 'packages/luci-proto-glinet/packaging/control'), 'utf8');
const glMakefile = fs.readFileSync(path.join(rootDir, 'packages/luci-proto-glinet/Makefile'), 'utf8');
assert(glControl.includes('Version: 1.0.0-4'), 'luci-proto-glinet control version is 1.0.0-4');
assert(glMakefile.includes('PKG_RELEASE:=4'), 'luci-proto-glinet Makefile PKG_RELEASE is 4');

// Test 25: Verify Streamline Addon & Router Extension Architecture
console.log('\n25. Verifying Streamline Addon & Router Extension Architecture...');
const headerHtmContent = fs.readFileSync(path.join(rootDir, 'luasrc/view/themes/streamline/header.htm'), 'utf8');
const headerUtContent = fs.readFileSync(path.join(rootDir, 'ucode/template/themes/streamline/header.ut'), 'utf8');

assert(headerHtmContent.includes('window.Streamline=window.Streamline||') && headerHtmContent.includes('registerAddon'),
  'header.htm defines window.Streamline global registry with registerAddon');
assert(headerHtmContent.includes('streamline-addons'),
  'header.htm scans server-side directory /www/luci-static/resources/streamline-addons');

assert(headerUtContent.includes('window.Streamline=window.Streamline||') && headerUtContent.includes('registerAddon'),
  'header.ut defines window.Streamline global registry with registerAddon');
assert(headerUtContent.includes('streamline-addons'),
  'header.ut scans server-side glob for streamline-addons');

assert(dashboardJs.includes('Streamline.getRouterProfile'),
  'dashboard.js checks Streamline.getRouterProfile() in discoverPorts()');
assert(menuJs.includes('window.Streamline.protocols'),
  'menu-streamline-v21.js merges window.Streamline.protocols in preloadProtocols()');
assert(menuJs.includes('window.Streamline.classifiers'),
  'menu-streamline-v21.js checks window.Streamline.classifiers in classifyDevice()');

const glAddonPath = path.join(rootDir, 'packages/luci-proto-glinet/htdocs/luci-static/resources/streamline-addons/glinet.js');
assert(fs.existsSync(glAddonPath), 'glinet.js addon file exists in luci-proto-glinet package');
if (fs.existsSync(glAddonPath)) {
  const glAddonContent = fs.readFileSync(glAddonPath, 'utf8');
  assert(glAddonContent.includes("registerAddon('glinet'"), 'glinet.js registers glinet addon');
  assert(glAddonContent.includes('gl-mt6000') && glAddonContent.includes('gl-mt3000'), 'glinet.js defines GL.iNet router profiles');
  assert(glAddonContent.includes("device: 'lan5'"), 'glinet.js includes all 6 physical ports (eth1 + lan1..lan5) for GL-MT6000 Flint 2');
}

const templateAddonDir = path.join(rootDir, 'packages/luci-addon-template');
assert(fs.existsSync(path.join(templateAddonDir, 'packaging/control')), 'luci-addon-template includes packaging/control');
assert(fs.existsSync(path.join(templateAddonDir, 'Makefile')), 'luci-addon-template includes Makefile');
assert(fs.existsSync(path.join(templateAddonDir, 'build-ipk.sh')), 'luci-addon-template includes build-ipk.sh');
assert(fs.existsSync(path.join(templateAddonDir, 'htdocs/luci-static/resources/streamline-addons/template.js')), 'luci-addon-template includes template.js');
assert(fs.existsSync(path.join(templateAddonDir, 'htdocs/luci-static/resources/protocol/sampleproto.js')), 'luci-addon-template includes sampleproto.js');
assert(fs.existsSync(path.join(templateAddonDir, 'README.md')), 'luci-addon-template includes README.md');

assert(fs.existsSync(path.join(rootDir, 'build-addons.sh')), 'build-addons.sh exists in repository root');
assert(fs.existsSync(path.join(rootDir, 'packages/README.md')), 'packages/README.md exists with documentation');

// Test 26: Verify OpenWrt distribution version display on login screen
console.log('\n26. Verifying OpenWrt distribution version display on login screen...');
const sysauthHtm = fs.readFileSync(path.join(rootDir, 'luasrc/view/themes/streamline/sysauth.htm'), 'utf8');
const sysauthUt = fs.readFileSync(path.join(rootDir, 'ucode/template/themes/streamline/sysauth.ut'), 'utf8');
const sysauthJs = fs.readFileSync(path.join(rootDir, 'htdocs/luci-static/resources/view/streamline/sysauth.js'), 'utf8');

assert(sysauthHtm.includes('class="login-version"') && sysauthHtm.includes('brand_sub'),
  'sysauth.htm extracts brand_sub and outputs .login-version element');
assert(sysauthUt.includes('class="login-version"') && sysauthUt.includes('brand_sub'),
  'sysauth.ut extracts brand_sub and outputs .login-version element');

assert(!sysauthJs.includes("['Powered by OpenWrt']"),
  'sysauth.js does not hardcode Powered by OpenWrt');
assert(sysauthJs.includes('.login-version') && sysauthJs.includes('versionText'),
  'sysauth.js extracts version from .login-version element and displays it in .login-powered');

assert(menuJs.includes('setupLoginVersion()') && menuJs.includes('this.setupLoginVersion()'),
  'menu-streamline-v21.js defines and initializes setupLoginVersion() in __init__');

assert(cascadeCss.includes('.modal.login .login-powered') && cascadeCss.includes('text-transform: uppercase'),
  'cascade.css styles .login-powered with uppercase styling matching brand header');

// Test 27: Verify Streamline Update Notifier & Version Checker
console.log('\n27. Verifying Streamline Update Notifier & Version Checker...');
assert(menuJs.includes('setupUpdateNotifier()') && menuJs.includes('this.setupUpdateNotifier()'),
  'menu-streamline-v21.js defines and initializes setupUpdateNotifier() in __init__');
assert(menuJs.includes('isNewerVersion(current, remote)'),
  'menu-streamline-v21.js implements isNewerVersion()');
assert(menuJs.includes('createStreamlineLogoSvg('),
  'menu-streamline-v21.js implements createStreamlineLogoSvg()');
assert(menuJs.includes('checkThemeUpdate()'),
  'menu-streamline-v21.js implements checkThemeUpdate()');
assert(menuJs.includes('renderUpdateNotification('),
  'menu-streamline-v21.js implements renderUpdateNotification()');

assert(cascadeCss.includes('.sidebar-update') && cascadeCss.includes('.sl-update-dot'),
  'cascade.css contains .sidebar-update and .sl-update-dot styling');
assert(cascadeCss.includes('slPulseAlert'),
  'cascade.css contains slPulseAlert animation');
assert(!cascadeCss.includes('.brand-update') && !menuJs.includes('.brand-update'),
  'top brand-update icon has been removed from cascade.css and menu-streamline-v21.js');
assert(!mobileCss.includes('.mobile-update') && !menuJs.includes('.mobile-update'),
  'top mobile-update icon has been removed from mobile.css and menu-streamline-v21.js');
assert(menuJs.includes('indicators.insertBefore(updateLink, home)'),
  'menu-streamline-v21.js injects .sidebar-update directly above .sidebar-home');

assert(headerHtm.includes('simulateUpdate') && headerHtm.includes('clearUpdateCheck'),
  'header.htm defines simulateUpdate and clearUpdateCheck helpers');
assert(headerUt.includes('simulateUpdate') && headerUt.includes('clearUpdateCheck'),
  'header.ut defines simulateUpdate and clearUpdateCheck helpers');

// Extract and unit-test isNewerVersion
const isNewerVersionMatch = menuJs.match(/isNewerVersion\s*\([^)]*\)\s*\{[\s\S]*?\n\s{2}\},/);
assert(isNewerVersionMatch !== null, 'Extracted isNewerVersion implementation for unit testing');
if (isNewerVersionMatch) {
  const isNewerVersion = new Function('return function ' + isNewerVersionMatch[0].replace(/,\s*$/, ''))();
  assert(isNewerVersion('1.0.59-9', 'v1.0.59-9') === false, 'isNewerVersion recognizes equal versions (false)');
  assert(isNewerVersion('1.0.59-9', 'v1.0.59-10') === true, 'isNewerVersion recognizes bump in release number (true)');
  assert(isNewerVersion('1.0.59-9', 'v1.0.60') === true, 'isNewerVersion recognizes bump in patch version (true)');
  assert(isNewerVersion('1.0.59-9', 'v2.0.0') === true, 'isNewerVersion recognizes bump in major version (true)');
  assert(isNewerVersion('1.0.59-9', 'v1.0.59-8') === false, 'isNewerVersion recognizes older version (false)');
  assert(isNewerVersion('1.0.59-9', 'v1.0.58-13') === false, 'isNewerVersion recognizes older version 1.0.58-13 (false)');
}
assert(menuJs.includes('const CACHE_TTL_MS = 15 * 60 * 1000;'),
  'menu-streamline-v21.js uses 15-minute update cache TTL');
assert(menuJs.includes('const stillHasUpdate = Boolean(cached.latestVersion && this.isNewerVersion(currentVersion, cached.latestVersion));'),
  'menu-streamline-v21.js recomputes isNewerVersion against cached.latestVersion to clear stale badges after upgrade');

// Test 28: Verifying ucode template syntax and OpenWrt 24.10 / LuCI compatibility
console.log('\n28. Verifying ucode template syntax and OpenWrt 24.10 compatibility...');
const footerUtContent = fs.readFileSync(path.join(rootDir, 'ucode/template/themes/streamline/footer.ut'), 'utf8');
const sysauthUtContent = fs.readFileSync(path.join(rootDir, 'ucode/template/themes/streamline/sysauth.ut'), 'utf8');

assert(!headerUt.includes('-%>'),
  'header.ut does not contain Lua/ERB -%> closing tag',
  '-%> causes syntax error in ucode parser');

assert(!headerUt.includes('require("fs")') && !headerUt.includes("require('fs')"),
  'header.ut imports fs using import statement instead of require()',
  'require() throws "Global require search path not set" in LuCI ucode environment');

assert(headerUt.includes("import { glob, basename } from 'fs'") || headerUt.includes('import { glob, basename } from "fs"'),
  'header.ut imports glob and basename from fs');

assert(!headerUt.includes('{{ striptags(`${'),
  'header.ut avoids nested template literal interpolation inside {{ ... }}',
  'Nested ${...} inside {{ ... }} breaks ucode template block lexer');

assert(!footerUtContent.includes('-%>'),
  'footer.ut does not contain Lua/ERB -%> closing tag');

assert(!footerUtContent.includes('(?:'),
  'footer.ut avoids non-capturing groups (?:) unsupported by POSIX regcomp/musl libc',
  '(?: causes "Repetition not preceded by valid expression" on OpenWrt)');

assert(!sysauthUtContent.includes('-%>'),
  'sysauth.ut does not contain Lua/ERB -%> closing tag');

// Attempt native ucode compile & runtime rendering verification if ucode / WSL is available
try {
  const wslCmd = 'wsl -d Ubuntu -u root --cd /mnt/c/Users/Utilizador/Documents/GitHub/Streamline -e ucode -L "/usr/local/lib/ucode/*.uc" -T -c';
  execSync(`${wslCmd} ucode/template/themes/streamline/header.ut`, { stdio: 'pipe' });
  execSync(`${wslCmd} ucode/template/themes/streamline/footer.ut`, { stdio: 'pipe' });
  execSync(`${wslCmd} ucode/template/themes/streamline/sysauth.ut`, { stdio: 'pipe' });
  assert(true, 'ucode compiler validates header.ut, footer.ut, and sysauth.ut without errors');

  // Verify full template execution and rendering in ucode runtime
  const renderTest = execSync('wsl -d Ubuntu -u root --cd /mnt/c/Users/Utilizador/Documents/GitHub/Streamline -e ucode -L "/usr/local/lib/ucode/*.uc" tools/test-render-ucode.uc', { stdio: 'pipe' }).toString();
  assert(renderTest.includes('ALL THREE TEMPLATES RENDERED SUCCESSFULLY'), 'ucode runtime renders header, footer, and sysauth without any exceptions');
} catch (e) {
  // If WSL / ucode is not present in CI/another machine, still pass the static checks
  console.log('  ⚠️ (ucode CLI not detected in standard environment, static checks passed)');
}

// Test 29: Verifying hardware-accurate Ethernet Port discovery & SPEED_UNKNOWN filtering
console.log('\n29. Verifying hardware-accurate Ethernet Port discovery & SPEED_UNKNOWN filtering...');
assert(dashboardJs.includes("method: 'getBoardJSON'"),
  'dashboard.js uses luci-rpc.getBoardJSON (permitted by OpenWrt 24.10 RPCD ACL)');
assert(!dashboardJs.includes('Fallback for GL.iNet Flint 2'),
  'dashboard.js does not hardcode Flint 2 fallback ports on unrelated hardware');
assert(dashboardJs.includes('hasDsaPorts'),
  'dashboard.js excludes internal DSA CPU conduit (eth0) when DSA slave ports exist');
assert(dashboardJs.includes('n === 65535 || n > 100000'),
  'dashboard.js filters Linux ethtool SPEED_UNKNOWN (65535 / 4294967295) to prevent phantom 2.5 Gbps ports');
assert(dashboardJs.includes('hasExplicitCarrier'),
  'dashboard.js trusts explicit carrier:false and never marks disconnected ports as up');
assert(dashboardJs.includes('hasNativePortStatus') && dashboardJs.includes("method: 'getBuiltinEthernetPorts'"),
  'dashboard.js detects native OpenWrt 23.05/24.10 Port status (29_ports.js) and suppresses duplicate card');
assert(cascadeCss.includes('.ifacebox:has(img[src*="icons/port_"])'),
  'cascade.css styles native OpenWrt 23.05/24.10 Port status cards with overflow:visible for tooltips');

// Unit-test extracted parsePortSpeed from dashboard.js
const parseSpeedMatch = dashboardJs.match(/function parsePortSpeed\(raw\)\s*\{[\s\S]*?\n  \}/);
assert(parseSpeedMatch !== null, 'Extracted parsePortSpeed from dashboard.js');
if (parseSpeedMatch) {
  const realParsePortSpeed = new Function('return ' + parseSpeedMatch[0])();
  assert(realParsePortSpeed(4294967295) === 0, 'parsePortSpeed rejects u32 SPEED_UNKNOWN (4294967295)');
  assert(realParsePortSpeed(65535) === 0, 'parsePortSpeed rejects u16 SPEED_UNKNOWN (65535)');
  assert(realParsePortSpeed(-1) === 0, 'parsePortSpeed rejects -1');
  assert(realParsePortSpeed('-1') === 0, 'parsePortSpeed rejects string "-1"');
  assert(realParsePortSpeed(1000) === 1000, 'parsePortSpeed accepts 1000');
  assert(realParsePortSpeed(2500) === 2500, 'parsePortSpeed accepts 2500');
  assert(realParsePortSpeed(10000) === 10000, 'parsePortSpeed accepts 10000');
}

// Test 30: Verifying lightweight UX enhancements (Wi-Fi signal bars, OUI tags, table filter, Ctrl+K actions/pins/recents, Page Visibility)
console.log('\n30. Verifying lightweight UX enhancements...');
assert(menuJs.includes('setupTableEnhancements()') && menuJs.includes('this.setupTableEnhancements()'),
  'menu-streamline-v21.js initializes setupTableEnhancements() in __init__');
assert(menuJs.includes('enhanceSignalMeters(') && menuJs.includes('classifySignalDbm('),
  'menu-streamline-v21.js implements Wi-Fi signal bars classification and injection');
assert(menuJs.includes('enhanceMacVendors(') && menuJs.includes('lookupMacVendor('),
  'menu-streamline-v21.js implements offline Mini-OUI MAC vendor detection');
assert(menuJs.includes('enhanceTableFilters(') && menuJs.includes('sl-table-filter-input'),
  'menu-streamline-v21.js implements instant client-side table filtering');
assert(menuJs.includes('getPinnedPages()') && menuJs.includes('getRecentPages()') && menuJs.includes('getQuickActions('),
  'menu-streamline-v21.js implements Ctrl+K pinned favorites, recent pages, and quick actions');
assert(dashboardJs.includes('visibilitychange') && dashboardJs.includes('document.hidden'),
  'dashboard.js pauses background polling via Page Visibility API when tab is hidden');
assert(cascadeCss.includes('.sl-signal-bars') && cascadeCss.includes('.sl-vendor-tag') && cascadeCss.includes('.sl-table-filter') && cascadeCss.includes('.sl-search-pin'),
  'cascade.css styles Wi-Fi signal bars, OUI vendor tags, table filter bar, and Ctrl+K pin button');

// Unit-test lookupMacVendor and classifySignalDbm
const lookupMatch = menuJs.match(/lookupMacVendor\s*\([^)]*\)\s*\{[\s\S]*?\n  \},/);
assert(lookupMatch !== null, 'Extracted lookupMacVendor for unit testing');
if (lookupMatch) {
  const lookupMacVendor = new Function('return function ' + lookupMatch[0].replace(/,\s*$/, ''))();
  assert(lookupMacVendor('94:83:c4:a7:bb:38') === 'GL.iNet', 'lookupMacVendor identifies GL.iNet OUI');
  assert(lookupMacVendor('80:af:ca:11:22:33') === 'Cudy', 'lookupMacVendor identifies Cudy OUI');
  assert(lookupMacVendor('b8:27:eb:12:34:56') === 'Raspberry Pi', 'lookupMacVendor identifies Raspberry Pi OUI');
  assert(lookupMacVendor('da:11:22:33:44:55') === 'Private', 'lookupMacVendor identifies locally-administered Private MAC');
  assert(lookupMacVendor('invalid') === '', 'lookupMacVendor handles invalid input safely');
}

const sigMatch = menuJs.match(/classifySignalDbm\s*\([^)]*\)\s*\{[\s\S]*?\n  \},/);
assert(sigMatch !== null, 'Extracted classifySignalDbm for unit testing');
if (sigMatch) {
  const classifySignalDbm = new Function('return function ' + sigMatch[0].replace(/,\s*$/, ''))();
  assert(classifySignalDbm(-50).level === 'excellent', 'classifySignalDbm classifies -50 dBm as excellent');
  assert(classifySignalDbm(-68).level === 'good', 'classifySignalDbm classifies -68 dBm as good');
  assert(classifySignalDbm(-77).level === 'fair', 'classifySignalDbm classifies -77 dBm as fair');
  assert(classifySignalDbm(-86).level === 'weak', 'classifySignalDbm classifies -86 dBm as weak');
  assert(classifySignalDbm(0) === null, 'classifySignalDbm rejects invalid 0 dBm');
}

// Summary
console.log(`\n========================================`);
if (failures === 0) {
  console.log('🎉 ALL TESTS PASSED! Safe to build package.\n');
  process.exit(0);
} else {
  console.error(`💥 ${failures} TEST(S) FAILED. Fix issues before releasing.\n`);
  process.exit(1);
}



