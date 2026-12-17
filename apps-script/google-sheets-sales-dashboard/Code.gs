/**
 * EBG OPERATIONS SALES DASHBOARD  -  Google Sheets version of the Excel "Dashboard" tab, with slicers.
 *
 * How it works (same idea as the Excel file):
 *   Daily Data   : one row per Date + Brand + Location. It is copied from your SALES DATA SHEET (menu: Set source sheet, then Sync data),
 *                  and can also be refreshed every hour automatically (menu: Turn on auto-sync).
 *   Dash Pivot   : a pivot table on Daily Data (Brand > Location > Date). The slicers filter this pivot.
 *   Dash Engine  : formulas that read the pivot and prepare the numbers for the KPI tiles and the 4 charts.
 *   Dashboard    : date + metric dropdowns, KPI tiles, 4 charts and the slicers (BRAND, LOCATION, MONTH).
 * Click a value in a slicer and everything on the Dashboard follows. Nothing here needs a manual refresh.
 *
 * Menu "Sales Dashboard":  Set source sheet   |   Build / rebuild dashboard   |   Sync data now   |   Turn on / off auto-sync   |   Add / reset slicers
 *
 * Definitions (same as the Excel file):
 *   Online (net) = Zomato Online + Swiggy Online + Ownly (net amounts).   Offline (net) = Net Sales - Online (includes dine-in).
 *   APC = Net Sales / Bill Cuts.   WTD = week from Monday, MTD = from the 1st of the month, both up to the picked date
 *   (or up to the latest date in the data when Date = All Dates).   The trend chart shows the latest 31 days and ignores the Date dropdown.
 */
const SD = {
  DATA: 'Daily Data',
  DASH: 'Dashboard',
  PIV: 'Dash Pivot',
  ENG: 'Dash Engine',
  TITLE: 'EBG OPERATIONS SALES DASHBOARD',
  DEFAULT_METRIC: 'Net Sales',
  METRICS: ['Gross Sales', 'Net Sales', 'Total Sales', 'Bill Cuts'],
  LAST: 20000,          // the formulas read the pivot down to this row
  ELAST: 3000           // and the engine lists down to this row
};

// Where the sales data comes from (the sheet that already has all the daily sales data)
const SRC = {
  URL: '',          // optional: paste the link (or ID) of the sales data sheet here. If blank, use the menu "Set source sheet".
  TAB: '',          // optional: name of the tab inside that sheet. Blank = the tab with Date, Brand, Location, Net Sales columns is found automatically.
  SYNC_HOURS: 1     // how often the auto-sync runs once it is switched on
};
// The Daily Data tab is written with exactly these columns (the source columns are matched by name, in any order)
const SD_TARGET = ['Date', 'Brand', 'Business Type', 'Location', 'Gross Sales', 'Net Sales', 'Total Sales', 'Bill Cuts', 'APC',
  'Zomato Online No. of Orders', 'Zomato Online Net Amount', 'Zomato Dine In No. of Orders', 'Zomato Dine In Net Amount',
  'Swiggy Online No. of Orders', 'Swiggy Online Net Amount', 'Swiggy Online Gross Amount', 'Swiggy Dine In No. of Orders', 'Swiggy Dine In Net Amount',
  'Ownly No. of Orders', 'Ownly Net Amount', 'Notes', 'Month'];
const SD_TEXT_COLS = ['Brand', 'Business Type', 'Location', 'Notes'];
const SRC_ALIAS = { outlet: 'Location', store: 'Location', storename: 'Location', locationname: 'Location', brandname: 'Brand',
                    bills: 'Bill Cuts', billcut: 'Bill Cuts', noofbills: 'Bill Cuts', reportdate: 'Date', salesdate: 'Date' };

// Column headers of the Daily Data tab that the dashboard uses (matched by name, so column order does not matter)
const SD_COLS = {
  date: 'Date', brand: 'Brand', loc: 'Location', gross: 'Gross Sales', net: 'Net Sales', total: 'Total Sales', bills: 'Bill Cuts',
  zOnNet: 'Zomato Online Net Amount', sOnNet: 'Swiggy Online Net Amount', oNet: 'Ownly Net Amount',
  sDineNet: 'Swiggy Dine In Net Amount', zDineNet: 'Zomato Dine In Net Amount',
  sOnOrd: 'Swiggy Online No. of Orders', zOnOrd: 'Zomato Online No. of Orders',
  sDineOrd: 'Swiggy Dine In No. of Orders', zDineOrd: 'Zomato Dine In No. of Orders', oOrd: 'Ownly No. of Orders',
  month: 'Month'
};

// Columns of the pivot output on the Dash Pivot tab (A5 = header row, data from row 6)
const PVC = { brand: 'A', loc: 'B', date: 'C', gross: 'D', net: 'E', total: 'F', bills: 'G', zOnNet: 'H', sOnNet: 'I', oNet: 'J',
              sDineNet: 'K', zDineNet: 'L', sOnOrd: 'M', zOnOrd: 'N', sDineOrd: 'O', zDineOrd: 'P', oOrd: 'Q' };
const PV_VALUES = [['gross', 'Gross'], ['net', 'Net'], ['total', 'Total'], ['bills', 'Bills'], ['zOnNet', 'Zomato Online Net'], ['sOnNet', 'Swiggy Online Net'],
                   ['oNet', 'Ownly Net'], ['sDineNet', 'Swiggy Dine In Net'], ['zDineNet', 'Zomato Dine In Net'], ['sOnOrd', 'Swiggy Online Orders'],
                   ['zOnOrd', 'Zomato Online Orders'], ['sDineOrd', 'Swiggy Dine In Orders'], ['zDineOrd', 'Zomato Dine In Orders'], ['oOrd', 'Ownly Orders']];

/* ------------------------------ menu and small helpers ------------------------------ */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Sales Dashboard')
    .addItem('1. Set source sheet (paste its link)', 'setSourceSheet')
    .addItem('2. Build / rebuild dashboard', 'buildSalesDashboard')
    .addSeparator()
    .addItem('Sync data now', 'syncFromSource')
    .addItem('Turn on auto-sync (every hour)', 'turnOnAutoSync')
    .addItem('Turn off auto-sync', 'turnOffAutoSync')
    .addSeparator()
    .addItem('Add / reset slicers', 'addDashboardSlicers')
    .addItem('Fill Month column', 'fillMonthColumn')
    .addToUi();
}

const colLetter_ = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

/** The Daily Data tab. A tab imported from a CSV is usually called Daily_Data: it is renamed to "Daily Data". */
function findDataSheet_(ss) {
  let sh = ss.getSheetByName(SD.DATA);
  if (sh) return sh;
  ['Daily_Data', 'Daily data', 'daily data', 'Daily_Data.csv', 'Daily Data.csv'].forEach(n => { if (!sh && ss.getSheetByName(n)) sh = ss.getSheetByName(n); });
  if (!sh) throw new Error('The tab "' + SD.DATA + '" was not found. Import your data first (File > Import) and name the tab "' + SD.DATA + '".');
  sh.setName(SD.DATA);
  return sh;
}

/** {header name: 1-based column number} of row 1; stops with a clear message when a needed column is missing. */
function headerMap_(sh) {
  const row = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0];
  const map = {};
  row.forEach((h, i) => { const k = String(h).trim(); if (k && !(k in map)) map[k] = i + 1; });
  const need = Object.keys(SD_COLS).map(k => SD_COLS[k]).filter(h => h !== SD_COLS.month);
  const missing = need.filter(h => !(h in map));
  if (missing.length) throw new Error('These columns are missing in row 1 of "' + sh.getName() + '": ' + missing.join(', '));
  return map;
}

/** 'yyyy-MM-dd' of a date or a text date (01-Nov-2026, 01/11/2026, 2026-11-01); '' when it is not a date. */
function isoOf_(v, tz) {
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  const pad = n => ('0' + n).slice(-2);
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
  m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);                    // dd/mm/yyyy
  if (m) return m[3] + '-' + pad(+m[2]) + '-' + pad(+m[1]);
  m = s.match(/^(\d{1,2})[\s\-\/.]+([A-Za-z]{3})[A-Za-z]*[\s\-\/.,]+(\d{4})/);   // 01-Nov-2026, 1 Nov 2026
  if (m) { const mi = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m[2].toLowerCase()); if (mi >= 0) return m[3] + '-' + pad(mi + 1) + '-' + pad(+m[1]); }
  return '';
}

/** A real date (midnight in the spreadsheet time zone) or null. */
function toDate_(v, tz) {
  if (v instanceof Date) return v;
  const iso = isoOf_(v, tz);
  return iso ? Utilities.parseDate(iso, tz, 'yyyy-MM-dd') : null;
}

/** Writes the Month label (for example "2026-11 Nov") for 'n' rows from 'firstRow'; text dates are turned into real dates. */
function fillMonthRows_(sh, firstRow, n, head) {
  if (n < 1 || firstRow < 2) return;
  const tz = sh.getParent().getSpreadsheetTimeZone();
  let mc = head[SD_COLS.month];
  if (!mc) { mc = sh.getLastColumn() + 1; sh.getRange(1, mc).setValue(SD_COLS.month); head[SD_COLS.month] = mc; }
  const dc = head[SD_COLS.date];
  const raw = sh.getRange(firstRow, dc, n, 1).getValues();
  let fixed = false;
  const dates = raw.map(r => { const d = toDate_(r[0], tz); if (d && !(r[0] instanceof Date)) fixed = true; return d; });
  if (fixed) sh.getRange(firstRow, dc, n, 1).setValues(dates.map((d, i) => [d || raw[i][0]])).setNumberFormat('dd-mmm-yyyy');
  sh.getRange(firstRow, mc, n, 1).setValues(dates.map(d => [d ? Utilities.formatDate(d, tz, 'yyyy-MM MMM') : '']));
}

/** Menu: fills the Month column for every row of Daily Data (the Month slicer uses it). */
function fillMonthColumn() {
  const ss = SpreadsheetApp.getActive();
  const sh = findDataSheet_(ss);
  const head = headerMap_(sh);
  fillMonthRows_(sh, 2, sh.getLastRow() - 1, head);
  ss.toast('Month column filled for ' + Math.max(sh.getLastRow() - 1, 0) + ' rows.', 'Sales Dashboard', 5);
}

/** New rows typed or pasted in Daily Data get their Month filled automatically. */
function onEdit(e) {
  try {
    const sh = e.range.getSheet();
    if (sh.getName() !== SD.DATA || e.range.getRow() < 2) return;
    const head = headerMap_(sh);
    const dc = head[SD_COLS.date];
    if (e.range.getColumn() > dc || e.range.getLastColumn() < dc) return;
    fillMonthRows_(sh, e.range.getRow(), e.range.getNumRows(), head);
  } catch (err) { /* never block an edit */ }
}

/* ------------------------------ build ------------------------------ */

/** Menu: copies the latest data from the source sheet (when one is set), then builds the dashboard. */
function buildSalesDashboard() {
  const ss = SpreadsheetApp.getActive();
  let note = '';
  if (sourceId_()) { const r = syncData_(); note = ' Data: ' + r.rows + ' rows from "' + r.tab + '".' + (r.missing.length ? ' Not found in the source (left blank): ' + r.missing.join(', ') + '.' : ''); }
  ss.toast(buildCore_() + note, 'Sales Dashboard', 12);
}

/** Builds the pivot, engine and dashboard tabs from the Daily Data tab; returns a short message. */
function buildCore_() {
  const ss = SpreadsheetApp.getActive();
  const data = findDataSheet_(ss);
  let head = headerMap_(data);
  fillMonthRows_(data, 2, data.getLastRow() - 1, head);          // Month label for every row
  head = headerMap_(data);
  data.setFrozenRows(1);

  // 1. pivot tab (deleted and created again, so the pivot is always fresh)
  const old = ss.getSheetByName(SD.PIV);
  const tmp = ss.insertSheet('tmp_' + Date.now());
  if (old) ss.deleteSheet(old);
  const piv = tmp; piv.setName(SD.PIV);
  buildPivot_(data, piv, head);

  // 2. engine tab and dashboard tab
  const eng = ss.getSheetByName(SD.ENG) || ss.insertSheet(SD.ENG);
  const dash = ss.getSheetByName(SD.DASH) || ss.insertSheet(SD.DASH);
  writeEngine_(eng);
  writeDashboard_(dash, eng);

  // 3. tab order and look
  piv.setTabColor('#9e9e9e'); eng.setTabColor('#9e9e9e'); dash.setTabColor('#0d47a1');
  ss.setActiveSheet(dash); ss.moveActiveSheet(1);
  ss.setActiveSheet(data); ss.moveActiveSheet(2);
  ss.setActiveSheet(eng); ss.moveActiveSheet(3);
  ss.setActiveSheet(piv); ss.moveActiveSheet(4);
  ss.setActiveSheet(dash);
  const blank = ss.getSheetByName('Sheet1');                       // the empty default tab of a new Google Sheet is not needed
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  SpreadsheetApp.flush();
  PropertiesService.getDocumentProperties().setProperty('LAYOUT', data.getRange(1, 1, 1, data.getLastColumn()).getValues()[0].join('|'));   // remembers which columns the pivot was built on
  let msg = 'Dashboard built.';
  try { addDashboardSlicers(true); msg += ' Slicers added: BRAND, LOCATION, MONTH.'; } catch (err) { msg += ' Slicers could not be added automatically: ' + err.message + ' Use Sales Dashboard > Add / reset slicers, or add them by hand (see the note on the Dashboard tab).'; }
  return msg;
}

/* ------------------------------ data source: copy the sales data sheet into Daily Data ------------------------------ */

function sourceId_() {
  const raw = String(SRC.URL || PropertiesService.getDocumentProperties().getProperty('SRC_ID') || '').trim();
  const m = raw.match(/\/d\/([a-zA-Z0-9_-]+)/);
  return m ? m[1] : raw;
}

/** The tab of the source book that holds the daily sales table, the header row and where each wanted column is. */
function findSourceTable_(book) {
  const want = {};
  SD_TARGET.forEach(h => { want[normKey_(h)] = h; });
  Object.keys(SRC_ALIAS).forEach(k => { if (!(k in want)) want[k] = SRC_ALIAS[k]; });
  let best = null;
  book.getSheets().forEach(sh => {
    if (SRC.TAB && sh.getName() !== SRC.TAB) return;
    const lr = sh.getLastRow(), lc = sh.getLastColumn();
    if (lr < 2 || lc < 2) return;
    const top = sh.getRange(1, 1, Math.min(15, lr), lc).getValues();
    for (let i = 0; i < top.length; i++) {
      const map = {};
      top[i].forEach((h, j) => { const t = want[normKey_(h)]; if (t && !(t in map)) map[t] = j; });
      if (['Date', 'Brand', 'Location', 'Net Sales'].every(h => h in map)) {
        const rows = lr - (i + 1);
        if (!best || rows > best.rows) best = { sheet: sh, headerRow: i + 1, map: map, rows: rows, lastCol: lc };
        break;
      }
    }
  });
  return best;
}
const normKey_ = s => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');

const num_ = v => {
  if (typeof v === 'number') return v;
  const s = String(v == null ? '' : v).replace(/[,\s\u20b9]|Rs\.?/g, '');
  if (s === '' || s === '-') return '';
  const n = Number(s);
  return isNaN(n) ? '' : n;
};

/** Copies the source table into the Daily Data tab (always the same columns, see SD_TARGET). Returns {rows, tab, missing, skipped}. */
function syncData_() {
  const ss = SpreadsheetApp.getActive();
  const id = sourceId_();
  if (!id) throw new Error('No source sheet is set. Use Sales Dashboard > 1. Set source sheet and paste the link of the sales data sheet.');
  let book;
  try { book = SpreadsheetApp.openById(id); } catch (e) { throw new Error('Cannot open the source sheet (check the link and that you have access): ' + e.message); }
  const t = findSourceTable_(book);
  if (!t) throw new Error('No tab with the columns Date, Brand, Location and Net Sales was found in "' + book.getName() + '". Set SRC.TAB at the top of the script to the tab name.');
  const srcTz = book.getSpreadsheetTimeZone(), tz = ss.getSpreadsheetTimeZone();
  const vals = t.rows > 0 ? t.sheet.getRange(t.headerRow + 1, 1, t.rows, t.lastCol).getValues() : [];
  const col = h => (h in t.map ? t.map[h] : -1);
  const out = [];
  let skipped = 0;
  vals.forEach(r => {
    const iso = isoOf_(r[t.map['Date']], srcTz);
    const brand = String(r[t.map['Brand']]).trim(), loc = String(r[t.map['Location']]).trim();
    if (!iso || !brand || !loc) { if (r.some(x => x !== '' && x !== null)) skipped++; return; }
    const d = Utilities.parseDate(iso, tz, 'yyyy-MM-dd');
    out.push(SD_TARGET.map(h => {
      if (h === 'Date') return d;
      if (h === 'Month') return Utilities.formatDate(d, tz, 'yyyy-MM MMM');
      if (h === 'Brand') return brand;
      if (h === 'Location') return loc;
      const c = col(h);
      if (h === 'APC') { if (c >= 0 && num_(r[c]) !== '') return num_(r[c]); const n = num_(r[col('Net Sales')]), b = num_(r[col('Bill Cuts')]); return (n !== '' && b) ? n / b : 0; }
      if (c < 0) return '';
      return SD_TEXT_COLS.indexOf(h) >= 0 ? String(r[c] == null ? '' : r[c]) : num_(r[c]);
    }));
  });
  let sh = ss.getSheetByName(SD.DATA);
  if (!sh) { try { sh = findDataSheet_(ss); } catch (e) { sh = ss.insertSheet(SD.DATA); } }
  const needRows = out.length + 2;
  if (sh.getMaxRows() < needRows) sh.insertRowsAfter(sh.getMaxRows(), needRows - sh.getMaxRows());
  if (sh.getMaxColumns() < SD_TARGET.length) sh.insertColumnsAfter(sh.getMaxColumns(), SD_TARGET.length - sh.getMaxColumns());
  sh.getRange(1, 1, sh.getMaxRows(), Math.max(sh.getMaxColumns(), SD_TARGET.length)).clearContent();
  sh.getRange(1, 1, 1, SD_TARGET.length).setValues([SD_TARGET]).setFontWeight('bold');
  if (out.length) {
    sh.getRange(2, 1, out.length, SD_TARGET.length).setValues(out);
    sh.getRange(2, 1, out.length, 1).setNumberFormat('dd-mmm-yyyy');
  }
  sh.setFrozenRows(1);
  const missing = SD_TARGET.filter(h => h !== 'Month' && h !== 'APC' && !(h in t.map) && ['Business Type', 'Notes'].indexOf(h) < 0);
  return { rows: out.length, tab: t.sheet.getName(), missing: missing, skipped: skipped };
}

/** Menu and timer: copies the latest data. When the column layout changed (or the dashboard is missing) the dashboard is rebuilt as well. */
function syncFromSource() {
  const ss = SpreadsheetApp.getActive();
  const r = syncData_();
  const sig = SD_TARGET.join('|');
  if (!ss.getSheetByName(SD.DASH) || PropertiesService.getDocumentProperties().getProperty('LAYOUT') !== sig) buildCore_();
  try { ss.toast('Synced ' + r.rows + ' rows from "' + r.tab + '".' + (r.skipped ? ' ' + r.skipped + ' rows skipped (no date, brand or location).' : '') +
    (r.missing.length ? ' Not found in the source (left blank): ' + r.missing.join(', ') + '.' : ''), 'Sales Dashboard', 8); } catch (e) { /* timer runs have no screen */ }
}

/** Menu: asks for the link of the sales data sheet, checks it and remembers it. */
function setSourceSheet() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.prompt('Source sheet', 'Paste the link (or the ID) of the Google Sheet that has the daily sales data:', ui.ButtonSet.OK_CANCEL);
  if (resp.getSelectedButton() !== ui.Button.OK) return;
  const raw = String(resp.getResponseText()).trim();
  const m = raw.match(/\/d\/([a-zA-Z0-9_-]+)/);
  const id = m ? m[1] : raw;
  let book;
  try { book = SpreadsheetApp.openById(id); } catch (e) { ui.alert('Cannot open that sheet. Check the link and that you have access to it.\n\n' + e.message); return; }
  const t = findSourceTable_(book);
  if (!t) { ui.alert('Opened "' + book.getName() + '" but found no tab with the columns Date, Brand, Location and Net Sales in the first 15 rows.\nTell me the tab and column names and I will adjust.'); return; }
  PropertiesService.getDocumentProperties().setProperty('SRC_ID', id);
  const missing = SD_TARGET.filter(h => h !== 'Month' && h !== 'APC' && !(h in t.map) && ['Business Type', 'Notes'].indexOf(h) < 0);
  ui.alert('Source set: "' + book.getName() + '", tab "' + t.sheet.getName() + '" (' + t.rows + ' data rows).' +
    (missing.length ? '\n\nThese columns were not found and will stay blank: ' + missing.join(', ') + '.' : '\n\nAll sales columns were found.') +
    '\n\nNext: Sales Dashboard > 2. Build / rebuild dashboard.');
}

function turnOnAutoSync() {
  turnOffAutoSync(true);
  ScriptApp.newTrigger('syncFromSource').timeBased().everyHours(SRC.SYNC_HOURS).create();
  SpreadsheetApp.getActive().toast('Auto-sync is on: the data is copied from the source sheet every ' + SRC.SYNC_HOURS + ' hour(s).', 'Sales Dashboard', 6);
}

function turnOffAutoSync(quiet) {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'syncFromSource') ScriptApp.deleteTrigger(t); });
  if (!quiet) SpreadsheetApp.getActive().toast('Auto-sync is off.', 'Sales Dashboard', 5);
}

/** The pivot the slicers filter: rows Brand > Location > Date, values = sums of the sales and order columns. */
function buildPivot_(data, piv, head) {
  if (piv.getMaxRows() < SD.LAST) piv.insertRowsAfter(piv.getMaxRows(), SD.LAST - piv.getMaxRows());
  piv.getRange('A1').setValue('DASH PIVOT - powers the Dashboard. Do not edit. The slicers on the Dashboard filter this pivot.').setFontWeight('bold');
  const src = data.getRange(colLetter_(1) + ':' + colLetter_(data.getLastColumn()));        // whole columns: new rows are picked up automatically
  const pt = piv.getRange('A5').createPivotTable(src);
  [['brand', 'Brand'], ['loc', 'Location'], ['date', 'Date']].forEach(x => {
    const g = pt.addRowGroup(head[SD_COLS[x[0]]]);
    try { g.setDisplayName(x[1]); } catch (e) { /* optional */ }
    try { g.showRepeatedLabels(); } catch (e) { /* optional */ }
    try { g.showTotals(false); } catch (e) { /* optional */ }
  });
  PV_VALUES.forEach(v => {
    const pv = pt.addPivotValue(head[SD_COLS[v[0]]], SpreadsheetApp.PivotTableSummarizeFunction.SUM);
    try { pv.setDisplayName(v[1]); } catch (e) { /* optional */ }
  });
  piv.getRange('C6:C' + SD.LAST).setNumberFormat('dd-mmm-yyyy');
  piv.getRange('D6:Q' + SD.LAST).setNumberFormat('#,##0');
}

/* ------------------------------ engine (formulas that read the pivot) ------------------------------ */

const pvR_ = k => "'" + SD.PIV + "'!$" + PVC[k] + '$6:$' + PVC[k] + '$' + SD.LAST;       // one pivot column
const engR_ = a => "'" + SD.ENG + "'!" + a;
const sumIn_ = (k, lo, hi) => 'SUMIFS(' + pvR_(k) + ',' + pvR_('date') + ',">="&' + lo + ',' + pvR_('date') + ',"<="&' + hi + ')';
const onlineIn_ = (lo, hi) => sumIn_('zOnNet', lo, hi) + '+' + sumIn_('sOnNet', lo, hi) + '+' + sumIn_('oNet', lo, hi);
const ordersIn_ = (lo, hi) => sumIn_('sOnOrd', lo, hi) + '+' + sumIn_('zOnOrd', lo, hi) + '+' + sumIn_('oOrd', lo, hi);
const crore_ = v => 'IF(' + v + '>=10000000,TEXT(' + v + '/10000000,"0.00")&"Cr",IF(' + v + '>=100000,TEXT(' + v + '/100000,"0.00")&"L",TEXT(' + v + ',"#,##0")))';

function writeEngine_(eng) {
  if (eng.getMaxRows() < SD.ELAST) eng.insertRowsAfter(eng.getMaxRows(), SD.ELAST - eng.getMaxRows());
  if (eng.getMaxColumns() < 36) eng.insertColumnsAfter(eng.getMaxColumns(), 36 - eng.getMaxColumns());
  eng.clear();
  const set = (a, f) => eng.getRange(a).setFormula(f);
  const val = (a, v) => eng.getRange(a).setValue(v);
  const L = SD.ELAST;
  const MET = "INDEX('" + SD.PIV + "'!$D$6:$G$" + SD.LAST + ',0,$L$2)';                    // the chosen metric column of the pivot
  const dateTxt = "TEXT(MAX($J$2,1),\"yyyy-mm-dd\")", hiTxt = 'TEXT($K$2,"yyyy-mm-dd")';
  const inRange = "Col2 is not null and Col2 >= date '\"&" + dateTxt + "&\"' and Col2 <= date '\"&" + hiTxt + "&\"'";
  // Google's query language has no HAVING, so: group and sum first (inner), then keep the non-zero rows and sort (outer)
  const ranked = (keyRange, h1) => '=IFERROR(QUERY(QUERY({' + pvR_(keyRange) + ',' + pvR_('date') + ',' + MET + '},"select Col1, sum(Col3) where Col1 is not null and ' + inRange +
    ' group by Col1 label Col1 \'k\', sum(Col3) \'v\'",0),"select Col1, Col2 where Col2 <> 0 order by Col2 desc label Col1 \'' + h1 + '\', Col2 \'Value\'",1),{"' + h1 + '","Value"})';

  val('A1', 'DASH ENGINE - powers the Dashboard (KPI tiles and charts). Do not edit.');
  // selection
  ['Selected date', 'Date from', 'Date to', 'Metric #', 'Metric'].forEach((h, i) => eng.getRange(1, 9 + i).setValue(h));
  set('I2', "=IF('" + SD.DASH + "'!$G$5=\"\",\"All Dates\",'" + SD.DASH + "'!$G$5)");
  set('J2', '=IF(OR(I2="All Dates",I2=""),0,IF(ISNUMBER(I2),I2,IFERROR(DATEVALUE(I2),0)))');
  set('K2', '=IF(J2=0,DATE(2999,12,31),J2)');
  set('L2', "=IFERROR(MATCH('" + SD.DASH + "'!$L$5,{\"Gross Sales\",\"Net Sales\",\"Total Sales\",\"Bill Cuts\"},0),3)");
  set('M2', '=INDEX({"Gross Sales","Net Sales","Total Sales","Bill Cuts"},1,L2)');
  // as-of date, week-to-date and month-to-date
  ['As-of date', 'WTD start (Mon)', 'MTD start', 'WTD Net', 'WTD Online', 'MTD Net', 'MTD Online'].forEach((h, i) => eng.getRange(1, 29 + i).setValue(h));
  set('AC2', '=IF(J2=0,MAX(' + pvR_('date') + '),K2)');
  set('AD2', '=IF(AC2=0,0,AC2-WEEKDAY(AC2,2)+1)');
  set('AE2', '=IF(AC2=0,0,DATE(YEAR(AC2),MONTH(AC2),1))');
  set('AF2', '=' + sumIn_('net', 'AD2', 'AC2'));
  set('AG2', '=' + onlineIn_('AD2', 'AC2'));
  set('AH2', '=' + sumIn_('net', 'AE2', 'AC2'));
  set('AI2', '=' + onlineIn_('AE2', 'AC2'));
  eng.getRange('AC2:AE2').setNumberFormat('dd-mmm-yyyy');
  // ranked locations (I:J) and brands (M:N): follow the slicers and the date; zero values are left out
  set('I5', ranked('loc', 'Location (full)'));
  set('M5', ranked('brand', 'Brand'));
  val('K5', 'Location (short)');
  for (let r = 6; r <= 15; r++) set('K' + r, '=IF(I' + r + '="","",IFERROR(TRIM(MID(I' + r + ',SEARCH("coffee ",I' + r + ')+7,60)),I' + r + '))');
  // daily trend (P:Q) follows the slicers, ignores the Date dropdown
  set('P5', '=IFERROR(QUERY({' + pvR_('date') + ',' + MET + '},"select Col1, sum(Col2) where Col1 is not null group by Col1 order by Col1 label Col1 \'Day\', sum(Col2) \'Value\'",0),{"Day","Value"})');
  val('S5', 'Trend label'); val('T5', 'Trend value');
  const n = 'COUNT($P$6:$P$' + L + ')';
  for (let r = 6; r <= 36; r++) {
    const i = 'MAX(0,' + n + '-31)+ROWS(S$6:S' + r + ')';
    set('S' + r, '=IFERROR(IF(' + i + '>' + n + ',"",TEXT(INDEX($P$6:$P$' + L + ',' + i + '),"dd mmm")),"")');
    set('T' + r, '=IFERROR(IF(' + i + '>' + n + ',NA(),INDEX($Q$6:$Q$' + L + ',' + i + ')),NA())');
  }
  // average per weekday (V:W)
  val('V5', 'Weekday'); val('W5', 'Avg per day');
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d, i) => {
    const r = 6 + i, sel = '($P$6:$P$' + L + '>0)*(WEEKDAY($P$6:$P$' + L + ',2)=' + (i + 1) + ')';
    val('V' + r, d);
    set('W' + r, '=IFERROR(SUMPRODUCT(' + sel + '*$Q$6:$Q$' + L + ')/MAX(1,SUMPRODUCT(' + sel + ')),0)');
  });
  // dates for the Date dropdown (newest first)
  val('Y5', 'Date dropdown list'); val('Y6', 'All Dates');
  set('Y7', '=IFERROR(SORT(UNIQUE(FILTER(' + pvR_('date') + ',ISNUMBER(' + pvR_('date') + '))),1,FALSE),"")');
  eng.getRange('Y7:Y' + L).setNumberFormat('dd-mmm-yyyy');
  eng.getRange('P6:P' + L).setNumberFormat('dd-mmm-yyyy');
  eng.getRange('J6:J' + L).setNumberFormat('#,##0'); eng.getRange('N6:N' + L).setNumberFormat('#,##0');
  eng.getRange('Q6:Q' + L).setNumberFormat('#,##0'); eng.getRange('T6:T36').setNumberFormat('#,##0'); eng.getRange('W6:W12').setNumberFormat('#,##0');
  eng.getRange('A1').setFontWeight('bold');
  ['I5', 'K5', 'M5', 'P5', 'S5', 'V5', 'Y5'].forEach(a => eng.getRange(a).setFontWeight('bold'));
}

/* ------------------------------ dashboard layout ------------------------------ */

/** Merges 'a1' and writes a value or a formula (text starting with '=') into its first cell only. */
function mergeSet_(sh, a1, content) {
  const rg = sh.getRange(a1);
  const first = rg.getCell(1, 1);
  if (content !== null && content !== undefined) { if (typeof content === 'string' && content.charAt(0) === '=') first.setFormula(content); else first.setValue(content); }
  rg.merge();
  return rg;
}

function writeDashboard_(sh, eng) {
  sh.getCharts().forEach(c => sh.removeChart(c));
  if (sh.getMaxColumns() < 24) sh.insertColumnsAfter(sh.getMaxColumns(), 24 - sh.getMaxColumns());
  if (sh.getMaxRows() < 62) sh.insertRowsAfter(sh.getMaxRows(), 62 - sh.getMaxRows());
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart();
  sh.clear();
  sh.setHiddenGridlines(true);
  const NAVY = '#0b1f3a', BLUE = '#1d3a5f', INK = '#1b2a41', GREY = '#5c6b7a', BG = '#eef1f6', LINE = '#dde3ec';
  const SOLID = SpreadsheetApp.BorderStyle.SOLID, THICK = SpreadsheetApp.BorderStyle.SOLID_THICK;

  // widths (px): A margin | B..D left panel | E gap | F..Q content (12 x 68) | R gap | S..W right panel
  const widths = [12, 12, 125, 70, 12].concat(new Array(12).fill(68), [12], new Array(5).fill(64));
  widths.forEach((w, i) => sh.setColumnWidth(i + 1, w));
  // heights (px)
  const H = { 1: 11, 2: 48, 3: 29, 4: 13, 5: 37, 6: 11, 7: 27, 8: 48, 9: 24, 10: 13, 11: 27, 12: 48, 13: 24, 14: 13, 15: 27, 16: 48, 17: 24, 57: 13, 58: 40 };
  for (let r = 1; r <= 62; r++) sh.setRowHeight(r, H[r] || 24);
  sh.getRange('A1:X62').setBackground('#ffffff').setFontFamily('Roboto').setFontColor(INK);
  sh.getRange('B1:R58').setBackground(BG);

  // title and subtitle
  sh.getRange('B1:R2').setBackground(NAVY);
  sh.getRange('B3:R3').setBackground(BLUE);
  mergeSet_(sh, 'C2:Q2', '="' + SD.TITLE + '  "&UPPER(TEXT(' + engR_('$AC$2') + ',"mmm"))&"\'"&TEXT(' + engR_('$AC$2') + ',"yy")')
    .setFontColor('#ffffff').setFontSize(20).setFontWeight('bold').setVerticalAlignment('middle').setHorizontalAlignment('left');
  mergeSet_(sh, 'C3:Q3', '="Metric: "&' + engR_('$M$2') + '&"   |   Date: "&IF(' + engR_('$I$2') + '="All Dates","All dates in selection",TEXT(' + engR_('$J$2') +
    ',"dd-mmm-yyyy"))&"   |   Brands: "&COUNTA(' + engR_('$M$6:$M$' + SD.ELAST) + ')&"   |   Locations: "&COUNTA(' + engR_('$I$6:$I$' + SD.ELAST) + ')&"   |   Source: Daily Data"')
    .setFontColor('#bfd0e4').setFontSize(10).setFontWeight('bold').setVerticalAlignment('middle');

  // controls: Date and Metric dropdowns
  sh.getRange('F5').setValue('DATE').setFontSize(9).setFontWeight('bold').setFontColor(GREY).setHorizontalAlignment('left').setVerticalAlignment('middle');
  sh.getRange('K5').setValue('METRIC').setFontSize(9).setFontWeight('bold').setFontColor(GREY).setHorizontalAlignment('right').setVerticalAlignment('middle');
  const box = (a, v) => mergeSet_(sh, a, v).setBackground('#ffffff').setFontSize(11).setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle')
    .setBorder(true, true, true, true, null, null, '#1ba3a3', SOLID);
  box('G5:I5', 'All Dates').setNumberFormat('dd-mmm-yyyy')
    .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(eng.getRange('Y6:Y' + SD.ELAST), true).setAllowInvalid(false).build());
  box('L5:N5', SD.DEFAULT_METRIC)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(SD.METRICS, true).setAllowInvalid(false).build());
  mergeSet_(sh, 'O5:Q5', '< pick from dropdowns').setFontSize(9).setFontColor(GREY).setFontStyle('italic').setVerticalAlignment('middle');

  const LO = engR_('$J$2'), HI = engR_('$K$2');
  const money = c => '=IF(' + c + '>=10000000,TEXT(' + c + '/10000000,"0.00")&" Crore",IF(' + c + '>=100000,TEXT(' + c + '/100000,"0.00")&" Lakh",IF(' + c + '>=1000,TEXT(' + c + '/1000,"0.00")&" Thousand",TEXT(' + c + ',"0"))))';
  const pct = (a, b) => 'TEXT(IFERROR(' + a + '/' + b + ',0),"0.0%")';
  // a tile = label row, value row, note row; the colour sits on top of the label
  const tile = (r, c1, c2, label, valueF, noteF, colour) => {
    const n = c2 - c1 + 1;
    const cell = (row, content) => mergeSet_(sh, colLetter_(c1) + row + ':' + colLetter_(c2) + row, content).setBackground('#ffffff').setHorizontalAlignment('center').setVerticalAlignment('middle');
    cell(r, label).setFontSize(9).setFontWeight('bold').setFontColor(GREY)
      .setBorder(true, null, null, null, null, null, colour, THICK);
    cell(r + 1, valueF).setFontSize(20).setFontWeight('bold').setFontColor(INK).setNumberFormat('#,##0');
    cell(r + 2, noteF).setFontSize(9).setFontColor(GREY);
    sh.getRange(r, c1, 3, n).setBorder(null, true, true, true, null, null, LINE, SOLID);
  };
  const colF = 6, colH = 8, colJ = 10, colL = 12, colN = 14, colP = 16;
  // row 7-9: six headline tiles
  tile(7, colF, colF + 1, 'GROSS SALES', '=' + sumIn_('gross', LO, HI), money('F8'), '#1ba3a3');
  tile(7, colH, colH + 1, 'NET SALES', '=' + sumIn_('net', LO, HI), money('H8'), '#1b2a41');
  tile(7, colJ, colJ + 1, 'TOTAL SALES', '=' + sumIn_('total', LO, HI), money('J8'), '#f39c12');
  tile(7, colL, colL + 1, 'BILL CUTS', '=' + sumIn_('bills', LO, HI), 'total bills in selection', '#2e86de');
  tile(7, colN, colN + 1, 'APC (NET / BILL)', '=IFERROR(H8/L8,0)', 'net sales per bill', '#e84393');
  tile(7, colP, colP + 1, 'ACTIVE LOCATIONS', '=COUNTA(' + engR_('$I$6:$I$' + SD.ELAST) + ')', 'with non-zero selected metric', '#27ae60');
  // row 11-13: online / offline / week / month
  tile(11, 6, 8, 'ONLINE SALES (NET)', '=' + onlineIn_(LO, HI),
    '=' + pct('F12', '(F12+I12)') + '&" of net | "&TEXT(' + ordersIn_(LO, HI) + ',"#,##0")&" orders"', '#1ba3a3');
  tile(11, 9, 11, 'OFFLINE SALES (NET)', '=H8-F12',
    '=' + pct('I12', '(F12+I12)') + '&" of net | "&TEXT(MAX(0,$L$8-(' + ordersIn_(LO, HI) + ')),"#,##0")&" bills"', '#1b2a41');
  tile(11, 12, 14, 'WTD NET SALES', '=' + engR_('$AF$2'),
    '="Online "&' + crore_(engR_('$AG$2')) + '&" | Offline "&' + crore_('(' + engR_('$AF$2') + '-' + engR_('$AG$2') + ')') + '&" | as of "&TEXT(' + engR_('$AC$2') + ',"dd mmm")', '#f39c12');
  tile(11, 15, 17, 'MTD NET SALES', '=' + engR_('$AH$2'),
    '="Online "&' + crore_(engR_('$AI$2')) + '&" | Offline "&' + crore_('(' + engR_('$AH$2') + '-' + engR_('$AI$2') + ')') + '&" | from "&TEXT(' + engR_('$AE$2') + ',"dd mmm")', '#2e86de');
  // row 15-17: platform tiles
  const platform = (c1, label, netK, ordK) => tile(15, c1, c1 + 2, label, '=' + sumIn_(netK, LO, HI),
    '=TEXT(' + sumIn_(ordK, LO, HI) + ',"#,##0")&" orders | "&' + pct(colLetter_(c1) + '16', '$H$8') + '&" of net sales"', '#8e44ad');
  platform(6, 'SWIGGY ONLINE (NET)', 'sOnNet', 'sOnOrd');
  platform(9, 'ZOMATO ONLINE (NET)', 'zOnNet', 'zOnOrd');
  platform(12, 'SWIGGY DINE IN (NET)', 'sDineNet', 'sDineOrd');
  platform(15, 'ZOMATO DINE IN (NET)', 'zDineNet', 'zDineOrd');

  // chart captions (they follow the Metric dropdown) and the tip
  const cap = (a, f) => mergeSet_(sh, a, f).setBackground('#ffffff').setFontWeight('bold').setFontSize(11).setFontColor(INK)
    .setVerticalAlignment('middle').setHorizontalAlignment('center').setBorder(true, null, null, null, null, null, LINE, SOLID);
  const M = engR_('$M$2');
  cap('F18:Q18', '="Daily trend - "&' + M + '&" (latest 31 days)"');
  cap('F31:K31', '="Brand ranking - "&' + M);
  cap('L31:Q31', '="Average per day by weekday - "&' + M);
  cap('F44:Q44', '="Top 10 locations - "&' + M);
  sh.getRange('F19:Q30').setBackground('#ffffff'); sh.getRange('F32:Q43').setBackground('#ffffff'); sh.getRange('F45:Q56').setBackground('#ffffff');
  mergeSet_(sh, 'C58:Q58',
    'Tip: slicers filter every KPI and chart (click a BRAND, LOCATION or MONTH value; clear the slicer to show all). Online = Zomato Online + Swiggy Online + Ownly; ' +
    'Offline = Net Sales - Online (incl. dine-in). WTD (week starts Monday) and MTD run up to the picked Date, or the latest date in the data when Date = All Dates. ' +
    'New rows added at the bottom of Daily Data appear automatically. Trend shows the latest 31 days and ignores the Date dropdown. ' +
    'If a slicer is missing: Data > Add a slicer, data range = Daily Data columns A:Z, column = Brand / Location / Month.')
    .setWrap(true).setFontSize(9).setFontColor(GREY).setVerticalAlignment('top');

  // charts
  const E = a => eng.getRange(a);
  const chart = (type, ranges, row, col, w, h, colour, extra) => {
    let b = sh.newChart().setChartType(type);
    ranges.forEach(r => { b = b.addRange(r); });
    b = b.setNumHeaders(0).setPosition(row, col, 2, 2).setOption('width', w).setOption('height', h).setOption('legend', { position: 'none' })
      .setOption('colors', [colour]).setOption('backgroundColor', '#ffffff').setOption('chartArea', { left: 70, top: 14, width: '88%', height: '72%' });
    if (extra) Object.keys(extra).forEach(k => { b = b.setOption(k, extra[k]); });
    sh.insertChart(b.build());
  };
  chart(Charts.ChartType.COLUMN, [E('S6:T36')], 19, 6, 812, 286, '#2e86de');
  chart(Charts.ChartType.BAR, [E('M6:N13')], 32, 6, 404, 286, '#1ba3a3', { reverseCategories: true });
  chart(Charts.ChartType.COLUMN, [E('V6:W12')], 32, 12, 404, 286, '#f39c12');
  chart(Charts.ChartType.BAR, [E('K6:K15'), E('J6:J15')], 45, 6, 812, 286, '#8e44ad', { reverseCategories: true });
}

/* ------------------------------ slicers ------------------------------ */

/**
 * Adds the three slicers (BRAND, LOCATION, MONTH) on the Dashboard. Each slicer filters the Daily Data columns A:Z,
 * which is exactly the source of the Dash Pivot, so every KPI and chart follows the slicers.
 */
function addDashboardSlicers(quiet) {
  const ss = SpreadsheetApp.getActive();
  const data = findDataSheet_(ss), dash = ss.getSheetByName(SD.DASH);
  if (!dash) throw new Error('Build the dashboard first (Sales Dashboard > Build / rebuild dashboard).');
  const head = headerMap_(data);
  if (!head[SD_COLS.month]) { fillMonthRows_(data, 2, data.getLastRow() - 1, head); }
  const lastCol = data.getLastColumn();
  const range = data.getRange(colLetter_(1) + ':' + colLetter_(lastCol));
  try { dash.getSlicers().forEach(s => s.remove()); } catch (e) { /* none */ }
  // title, column (1-based in Daily Data; the range starts at column A so it is the same inside the range), anchor row, anchor column, x, y, width, height
  const defs = [['BRAND', head[SD_COLS.brand], 4, 2, 0, 0, 205, 330], ['MONTH', head[SD_COLS.month], 2, 19, 0, 0, 300, 120], ['LOCATION', head[SD_COLS.loc], 8, 19, 0, 0, 300, 420]];
  const errors = [];
  defs.forEach(d => {
    try {
      const sl = dash.insertSlicer(range, d[2], d[3], d[4], d[5]);
      sl.setTitle(d[0]);
      try { sl.setColumnFilterCriteria(d[1], SpreadsheetApp.newFilterCriteria().setHiddenValues([]).build()); } catch (e1) { sl.setColumnFilterCriteria(d[1], null); }
      try { sl.setApplyToPivotTables(true); } catch (e2) { /* default is true */ }
      try { sl.setBackgroundColor('#eef1f6'); } catch (e3) { /* optional */ }
      try { sl.setPosition(d[2], d[3], d[4], d[5]); } catch (e4) { /* optional */ }
    } catch (err) {
      errors.push(d[0] + ': ' + err.message);
      if (typeof Sheets !== 'undefined') {                         // fallback: Sheets advanced service (also lets us set the size)
        try { addSlicerViaApi_(ss, data, dash, d, lastCol); errors.pop(); } catch (e5) { errors.push(d[0] + ' (API): ' + e5.message); }
      }
    }
  });
  if (errors.length) throw new Error(errors.join(' | ') + '  Manual way: click the Dashboard, Data > Add a slicer, data range = ' + SD.DATA + '!A:' + colLetter_(lastCol) + ', pick the column, then drag the slicer into place.');
  if (!quiet) ss.toast('Slicers added: BRAND, MONTH, LOCATION. Click a value in a slicer to filter the dashboard.', 'Sales Dashboard', 8);
}

function addSlicerViaApi_(ss, data, dash, d, lastCol) {
  const req = { addSlicer: { slicer: {
    spec: { dataRange: { sheetId: data.getSheetId(), startColumnIndex: 0, endColumnIndex: lastCol }, columnIndex: d[1] - 1, title: d[0], applyToPivotTables: true },
    position: { overlayPosition: { anchorCell: { sheetId: dash.getSheetId(), rowIndex: d[2] - 1, columnIndex: d[3] - 1 },
                                   offsetXPixels: d[4], offsetYPixels: d[5], widthPixels: d[6], heightPixels: d[7] } } } } };
  Sheets.Spreadsheets.batchUpdate({ requests: [req] }, ss.getId());
}
