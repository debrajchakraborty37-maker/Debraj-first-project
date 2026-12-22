/**
 * SALES LEADER_BRAND_PERFORMANCE
 *
 * Tabs written by "Performance > Refresh data" (manual refresh only; no auto-update):
 *   Master Dashboard  : one-page view for management (KPI tiles, insights, charts, leader and brand tables, checks)
 *   Leader Performance: MTD (month to date) - one row per Leader x Brand (x Lead Source counted in the CRM column). Formerly named "Performance".
 *   FTD Performance   : the same layout for the report day only (FTD = "for the day", normally yesterday)
 *   Lead Frequency Dashboard: brand-wise and sales leader-wise Lead Frequency (the same phone number coming for different brands) mapped with Lead Quality %: tiles, insights, charts, tables, brand matrix
 *   Brand Performance : the same as Leader Performance (MTD) with the columns swapped: Brand Name in column A, Sales Leader Name in column B,
 *                       rows grouped by brand (brand name shown once per brand)
 *
 * Sources (Master = Master PM Report v5, EBG = EBG Ad Accounts):
 *                        MTD                                   FTD
 *   Lead Target         : Master > Prep_Req column H           Master > Prep_Req column G
 *   Budget              : monthly budget x MTD days / 30       monthly budget / 30      (Master > Prep_Req column F, Settings B14)
 *   Lead Achieved: META : EBG > This Month (MTD) column G      EBG > Yesterday column G (grouped to brands through Master > Maps)
 *   META Spent          : EBG > This Month (MTD) column F      EBG > Yesterday column F
 *                         The one ad account shared by two brands (Carlton Suites 2: Acer + Realty) is split with the
 *                         Master's Manual_Spend entry for the period (MTD: columns E:G, FTD: columns B:D); the rest goes to Realty.
 *   Lead Achieved: CRM  : Facebook leads only. Lead Source = Master > CRM_Dump column F, matched row-by-row to
 *                         Master > Prep_Leads (Report Brand, Report Leader, In MTD = column I, In FTD = column J).
 *   Number of Quality Leads : those CRM leads whose Status (Master > CRM_Dump column A) is in QUALITY_STATUSES.
 *   Qualified Lead %    : (Number of Quality Leads x 100) / Lead Achieved: CRM.
 *   Lead Frequency      : leads of the row that were also generated for another brand. A lead = the same phone number (last 10 digits of
 *                         'Unique lead ID', the part before the _) in the Daily Brand-Wise TAT Source Sheet > Source Data; counted per
 *                         Leader x Brand x Lead Source for the period (MTD / FTD), at most the row's CRM leads.
 *   Checks              : Master > MTD/FTD Brand wise (target, Meta leads, spend) and MTD/FTD Leader wise (column E, CRM).
 *
 * Brand rules (kept separate, never merged):
 *   Daewoo (Aryan) = Meta account "Daewoo Appliances Affairs Studio"
 *   S.O Daewoo     = Meta account "Daewoo x ShootOrder"
 *
 * "Performance > Send Email": sends ONE e-mail (to CFG.EMAIL_TO): month-end lead projection as the headline, an "Actions needed" block
 *   (action, owner, by when), brand-wise table (lead target, CPL actual vs target, cost per CRM lead, spend), sales leader-wise lead gaps
 *   (leads only), the top 5 leader x brand lead gaps and a Lead Frequency analysis (the same phone number coming for different brands: insights, Lead Frequency bands, brand-wise and sales leader-wise tables with Lead Quality %, brand pairs). Brands over budget are split into: Pause (target met), Cost efficiency (over
 *   budget and short on leads), and low leads under budget (fix tracking / sync, creative or conversion; never "spend more" unless the
 *   budget left can close the gap). CPL = Meta spend / Meta leads (as in the Master); cost per CRM lead = Meta spend / CRM Facebook leads.
 *
 * Red + bold alerts:
 *   META Spent        : red when Meta Spent is above the Budget of that leader-brand pair
 *   Lead Achieved CRM : red when the pair's CRM leads are below its Lead Target
 */
const CFG = {
  OUT_SHEET_ID: 'PASTE_THIS_SHEET_ID', // this sheet
  OUT_TAB:      'Leader Performance',                            // MTD tab (was named 'Performance'; renamed automatically on refresh, see RENAME_TABS)
  FTD_TAB:      'FTD Performance',                               // FTD tab
  LF_TAB:       'Lead Frequency Dashboard',                      // brand-wise and sales leader-wise Lead Frequency mapped with Lead Quality %
  BRAND_TAB:    'Brand Performance',                             // MTD tab with Brand in column A and Sales Leader in column B
  DASH_TAB:     'Master Dashboard',                              // dashboard tab
  RENAME_TABS:  { 'Performance': 'Leader Performance' },         // old tab name -> new name: renamed on refresh when the old tab exists and the new one does not
  REMOVE_TABS:  ['Sheet2'],                                      // tabs deleted on refresh (only if cell A1 reads "Sales Leader Name"): Sheet2 is an old copy of the Leader Performance layout
  MASTER_ID:    'PASTE_MASTER_PM_REPORT_SHEET_ID',  // Master PM Report v5
  EBG_ID:       'PASTE_EBG_AD_ACCOUNTS_SHEET_ID',  // EBG Ad Accounts
  META_SOURCE:  'EBG',                       // 'EBG' = Meta leads/spend from EBG tabs | 'MASTER' = Master > MTD/FTD Brand wise
  SHARED_SPLIT: 'MANUAL',                    // shared ad account: 'MANUAL' = split with Master > Manual_Spend | 'MAPS' = whole account to its Maps brand
  CRM_SOURCES:  ['Facebook'],                // lead sources counted in the CRM column (CRM_Dump column F)
  QUALITY_STATUSES: ['Qualified', 'Details Shared', 'Meeting Scheduled', 'Meeting Conducted', 'Negotiation',
                     'Follow-Up', 'Token Received', 'Agreement Signed', 'Won'],  // CRM_Dump column A
  EXCLUDE_LEADERS: ['Unassigned'],           // leaders left out of the tables (add more names if needed)
  ALLOCATE_META: true,         // true  = split each brand's Meta leads/spend across its leaders (totals stay exact)
                               // false = repeat the full brand figure on every leader-brand pair
  ALLOCATE_BASIS: 'REQUEST',   // how to split (only if the TAT Source Sheet cannot be read): 'REQUEST' = share of requested leads/day
                               //               'CRM'     = share of actual CRM leads
  META_BY_LEADER: true,        // true  = Lead Achieved: META of a Sales Leader = the Meta-platform leads (Facebook Lead ID / Facebook Ad Set ID in the TAT Source Sheet, or Lead Source Facebook)
                               //         assigned to that leader for that brand in the period. Meta leads of the brand that are not assigned to any leader are shown on the row
                               //         CFG.NO_LEADER_LABEL, so the brand total still ties to the EBG Ad Accounts sheet
                               // false = old method: split the brand's Meta leads across its leaders by ALLOCATE_BASIS
  SPEND_BASIS: 'META',         // how the brand's Meta spend is split across its leaders when META_BY_LEADER is on: 'META' = share of the leaders' Meta leads (CPL stays meaningful)
                               //                                                                               'REQUEST' = old split by requested leads/day
  NO_LEADER_LABEL: 'Meta leads not in CRM (no leader)',  // row of the Meta leads of a brand that no Sales Leader has (the lead never reached the CRM)
  LEAD_ID_HEADERS: ['Unique lead ID'], // Lead Frequency: column(s) of the TAT Source Sheet > Source Data that identify a lead: a phone number (optionally followed by _Brand) or an e-mail. Every column with this header is read
  CRM_RED_RULE: 'TARGET',      // CRM shown red when below: 'TARGET' = Lead Target | 'META' = Meta leads
  LEADER_ONCE: true,           // true = show each leader name once; false = repeat on every row
  EMAIL_TO:   'PASTE_RECIPIENT_EMAIL',   // "Send Email" button: who receives the report (add more with commas: 'a@x.com, b@x.com')
  EMAIL_NAME: 'CRM Team',              // sender name shown on the e-mail
  EMAIL_MAX_ROWS: 10,                  // rows shown per table in the e-mail (the rest are summarised as "+ N more")
  EMAIL_MAX_ACTIONS: 8,                // rows in the "Actions needed" block
  OWNER_SPEND: 'Performance Marketing',// owner of spend actions (pause, cost efficiency, creative); lead-gap actions are owned by the sales leaders
  OWNER_CRM:  'CRM Team',              // owner of tracking / sync actions (Meta leads that do not reach the CRM)
  EMAIL_SYNC_GAP: 25,                  // % of Meta leads not in the CRM (as Facebook leads) above which the action is "fix tracking and sync"
  DUE_PAUSE_DAYS: 0,                   // "by when" for pause actions: 0 = today
  DUE_FIX_DAYS: 3                      // "by when" for fix actions: days after sending
};

// The two periods share one engine. Column positions are 0-based indexes into the Master / EBG ranges.
const PERIODS = {
  MTD: { key: 'MTD', label: 'MTD', tab: CFG.OUT_TAB, ebgTab: 'This Month (MTD)', targetIdx: 7, flagIdx: 8,
         mDate: 4, mLeads: 5, mCpl: 6, brandTab: 'MTD Brand wise', leaderTab: 'MTD Leader wise', color: '#1976d2' },
  FTD: { key: 'FTD', label: 'FTD', tab: CFG.FTD_TAB, ebgTab: 'Yesterday', targetIdx: 6, flagIdx: 9,
         mDate: 1, mLeads: 2, mCpl: 3, brandTab: 'FTD Brand wise', leaderTab: 'FTD Leader wise', color: '#e65100' }
};

const SOURCES = ['Facebook', 'Whatsapp Cloud API', 'Website', 'Other'];

// Layout of the period tabs: main table = columns A:M (13 columns, M = Lead Frequency); the check blocks start at column O.
const NC = 13;
const SC = 15;
const INFO_ROWS = 26, KEY_ROW = 28, CHK_TITLE = 30, CHK_HEAD = 31, CHK_DATA = 32;

// Safety net so the two Daewoo brands can never be merged or mixed up.
const BRAND_FIX = {
  'daewoo':         'S.O Daewoo',      // Meta: Daewoo x ShootOrder
  'daewoo (aryan)': 'Daewoo (Aryan)'   // Meta: Daewoo Appliances Affairs Studio
};

/* ------------------------------ small helpers ------------------------------ */

const clean_ = s => String(s == null ? '' : s).trim();
const norm_ = s => clean_(s).toLowerCase();
const list_ = s => clean_(s).split(',').map(norm_).filter(Boolean);
const normStatus_ = s => clean_(s).toLowerCase().replace(/[-\s]+/g, ' ');   // "Follow-Up" = "follow up"
const p1_ = n => (Math.round(n * 10) / 10).toFixed(1);

/** Indian digit grouping, no decimals: 5486176 -> 54,86,176 */
function inr_(n) {
  const neg = n < 0;
  const s = String(Math.round(Math.abs(n)));
  let out = s.slice(-3);
  const rest = s.slice(0, -3);
  if (rest) out = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + out;
  return (neg ? '-' : '') + out;
}

function zeroSrc_() {
  return { 'Facebook': 0, 'Whatsapp Cloud API': 0, 'Website': 0, 'Other': 0 };
}

function newPair_(leader, brand) {
  return { leader, brand, target: 0, perDay: 0, monthlyBudget: 0, crm: 0, quality: 0, metaN: 0,
           src: zeroSrc_(), qsrc: zeroSrc_(), fsrc: zeroSrc_() };
}

function canonSource_(v) {
  const s = norm_(v);
  if (s.indexOf('whatsapp') >= 0 || s.indexOf('whats app') >= 0) return 'Whatsapp Cloud API';  // any WhatsApp spelling
  if (s === 'facebook') return 'Facebook';
  if (s === 'website') return 'Website';
  return 'Other';
}

/** Removes any leftover auto-refresh triggers from an earlier version, so nothing runs by itself. */
function removeAutoRefresh() {
  try {
    ScriptApp.getProjectTriggers().forEach(t => {
      const f = t.getHandlerFunction();
      if (f === 'onSourceChange' || f === 'autoRefreshCheck') ScriptApp.deleteTrigger(t);
    });
    PropertiesService.getScriptProperties().deleteAllProperties();
  } catch (err) { /* ignore */ }
}

function onOpen() {
  removeAutoRefresh();
  SpreadsheetApp.getUi()
    .createMenu('Performance')
    .addItem('Refresh data', 'refreshPerformance')
    .addItem('Refresh Brand Performance (1 tab)', 'refreshBrandPerformance')
    .addItem('Refresh Lead Frequency Dashboard (1 tab)', 'refreshLeadFrequency')
    .addItem('Refresh MTM-Trends (2 tabs)', 'refreshMtmTrends')
    .addSeparator()
    .addItem('Send Email', 'sendImprovementEmail')
    .addToUi();
}

/* ------------------------------ main entry ------------------------------ */

function refreshPerformance() {
  const ctx = loadContext_(true);                           // Master settings, maps, requirement, CRM rows (read once)
  const out = SpreadsheetApp.openById(CFG.OUT_SHEET_ID);
  const mtd = computePeriod_(ctx, PERIODS.MTD);
  const ftd = computePeriod_(ctx, PERIODS.FTD);
  renameOldTabs_(out);                                  // 'Performance' -> 'Leader Performance' (first refresh only)
  writePeriod_(out, mtd);
  writePeriod_(out, ftd);
  writePeriod_(out, brandView_(mtd));                   // Brand Performance: same data as Leader Performance, brand first
  buildDashboard_(out, ctx, mtd, ftd);
  if (ctx.leadFreq.ok) lfWriteDashboard_(out, ctx, ctx.leadFreq);
  orderTabs_(out);
  if (!ctx.leadFreq.ok) out.toast('Lead Frequency is empty: ' + (ctx.leadFreq.note || 'no lead id found') + ' (see CFG.LEAD_ID_HEADERS).', 'Performance', 10);
  out.toast('Refreshed: Master Dashboard, Leader Performance (MTD, ' + mtd.rows.length + ' rows), FTD Performance (' +
            ftd.rows.length + ' rows) and Brand Performance.', 'Performance', 6);
}

/** Refreshes only the Brand Performance tab (the other tabs are not touched). */
function refreshBrandPerformance() {
  const ctx = loadContext_(true);
  const out = SpreadsheetApp.openById(CFG.OUT_SHEET_ID);
  const mtd = computePeriod_(ctx, PERIODS.MTD);
  renameOldTabs_(out);
  writePeriod_(out, brandView_(mtd));
  orderTabs_(out);
  out.toast('Refreshed: Brand Performance (MTD, ' + mtd.rows.length + ' rows).', 'Performance', 6);
}

/**
 * Brand Performance = the MTD result of the Leader Performance tab with the first two columns swapped
 * (A = Brand Name, B = Sales Leader Name; E:F swapped the same way), rows sorted by brand, then leader, then lead source.
 * Every number is the same as on the Leader Performance tab, so the totals and the check blocks tie exactly.
 */
function brandView_(R) {
  const order = R.rows.map((r, i) => i).sort((a, b) => {
    const x = R.rows[a], y = R.rows[b];
    return x[1].localeCompare(y[1]) || x[0].localeCompare(y[0]) || (SOURCES.indexOf(x[6]) - SOURCES.indexOf(y[6]));
  });
  const swap = r => [r[1], r[0], r[2], r[3], r[5], r[4], r[6], r[7], r[8], r[9], r[10], r[11], r[12]];
  return Object.assign({}, R, {
    P: Object.assign({}, R.P, { tab: CFG.BRAND_TAB, color: '#00897b' }),
    rows: order.map(i => swap(R.rows[i])),
    rowInfo: order.map(i => R.rowInfo[i]),
    swap: true
  });
}

/* ------------------------------ Send Email: month-end projection and actions needed ------------------------------ */

/**
 * "Performance > Send Email". Works out the MTD numbers fresh (same engine as the Leader Performance tab) and sends ONE e-mail:
 * the month-end projection as the headline, an "Actions needed" block (action, owner, by when), then brand-wise tables (lead target, CPL, spend),
 * sales leader-wise tables (leads only) and the biggest lead gaps by leader x brand.
 */
function sendImprovementEmail() {
  const ctx = loadContext_(true);
  const mtd = computePeriod_(ctx, PERIODS.MTD);
  const ym = ctx.fmt(ctx.reportDate, 'yyyy-MM');
  const dim = new Date(Date.UTC(+ym.substr(0, 4), +ym.substr(5, 2), 0)).getUTCDate();      // days in the report month
  const due = n => (n > 0 ? 'By ' : 'Today, ') + ctx.fmt(new Date(Date.now() + n * 86400000), 'd MMM');
  const rep = improvementReport_(mtd, {
    from: ctx.fmt(ctx.reportDate, "'1' MMM"), to: ctx.fmt(ctx.reportDate, 'd MMM yyyy'),
    days: ctx.days, dim: dim, divisor: ctx.divisor,
    freq: ctx.leadFreq.ok ? ctx.leadFreq.analysis : null, freqNote: ctx.leadFreq.ok ? '' : (ctx.leadFreq.note || 'no lead id found'),
    duePause: due(CFG.DUE_PAUSE_DAYS), dueFix: due(CFG.DUE_FIX_DAYS)
  });
  MailApp.sendEmail({ to: CFG.EMAIL_TO, subject: rep.subject, body: rep.text, htmlBody: rep.html, name: CFG.EMAIL_NAME });
  try { SpreadsheetApp.openById(CFG.OUT_SHEET_ID).toast('E-mail sent to ' + CFG.EMAIL_TO + ': ' + rep.summary, 'Send Email', 8); } catch (e) { /* toast is optional */ }
}

const lakh_ = n => {                                           // Rs 54.9 L, Rs 1.20 Cr, Rs 8,500
  const a = Math.abs(n), sg = n < 0 ? '-' : '';
  if (a >= 1e7) return sg + 'Rs ' + (a / 1e7).toFixed(2) + ' Cr';
  if (a >= 1e5) return sg + 'Rs ' + (a / 1e5).toFixed(2) + ' L';
  return sg + 'Rs ' + inr_(a);
};
const esc_ = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The two red alerts of the sheet, for one brand, one sales leader or one leader-brand pair. */
function redFlags_(x) {
  const lowLeads = x.target > 0 && x.crm < x.target;               // CRM leads below the Lead Target (red on the sheet)
  const over = x.spend > x.budget + 0.5;                           // Meta spend above the Budget (red on the sheet; includes spend with no budget)
  return { lowLeads: lowLeads, over: over, gap: lowLeads ? x.target - x.crm : 0, overBy: over ? x.spend - x.budget : 0 };
}

/** The four cases a brand can be in (rank = order in the e-mail). */
const EMAIL_CASES = {
  PAUSE:      { rank: 0, label: 'Pause: target met',                            color: '#e65100' },
  EFFICIENCY: { rank: 1, label: 'Cost efficiency: over budget, short on leads', color: '#c62828' },
  LOWLEADS:   { rank: 2, label: 'Fix conversion, tracking, creative',           color: '#6a1b9a' },
  SCALE:      { rank: 3, label: 'Budget can close the gap',                     color: '#1565c0' }
};

/** Builds the e-mail (HTML + plain text) from one MTD result. Pure function: no Apps Script services, so it can be tested. */
function improvementReport_(mtd, info) {
  const RED = '#c62828', MAX = CFG.EMAIL_MAX_ROWS, MAXA = CFG.EMAIL_MAX_ACTIONS;
  const T = mtd.totals, days = info.days, dim = info.dim || days, left = Math.max(dim - days, 0);
  const tf = dim / days;                                  // MTD -> full month (leads and lead target)
  const bf = (info.divisor || 30) / days;                 // MTD budget -> monthly budget (the Master spreads the monthly budget over 'divisor' days)
  const rs = n => 'Rs ' + inr_(n);
  const rate_ = n => n >= 10 ? inr_(n) : p1_(n);
  const approx = n => { const s = Math.abs(n) >= 1000 ? 100 : 10; return Math.round(n / s) * s; };
  const strip = x => x.replace(/<br>/g, ' / ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&rarr;/g, '->');
  const key = norm_;

  // ---- one record per brand / leader / leader-brand pair, with month figures, CPL and the case
  const enrich = a => {
    const f = redFlags_(a);
    const mT = a.target * tf, mB = a.budget * bf;                      // full-month lead target and budget
    const meta = a.meta || 0;                                          // Meta leads (EBG, all lead sources)
    const cpl = meta > 0 ? a.spend / meta : null;                      // CPL = Meta spend / Meta leads (the same CPL as the Master)
    const cplCrm = a.crm > 0 ? a.spend / a.crm : null;                 // cost per CRM (Facebook) lead
    const notInCrm = meta > 0 ? Math.max(meta - a.crm, 0) * 100 / meta : null;   // % of Meta leads that are not CRM Facebook leads
    const tcpl = mT > 0 && mB > 0 ? mB / mT : null;                    // target CPL = monthly budget / monthly lead target
    const need = Math.max(mT - a.crm, 0);                              // leads still missing for the month target
    const room = Math.max(mB - a.spend, 0);                            // budget not yet spent this month
    const buy = cplCrm ? room / cplCrm : 0;                            // CRM leads the remaining budget buys at today's cost per CRM lead
    const perDayNow = days > 0 ? a.crm / days : 0, perDayNeed = left > 0 ? need / left : null;
    let kind = '';
    if (f.over && !f.lowLeads) kind = 'PAUSE';                         // over budget because it over-delivered (or has no lead target)
    else if (f.over && f.lowLeads) kind = 'EFFICIENCY';                // over budget and short on leads
    else if (f.lowLeads) kind = (cplCrm && tcpl && cplCrm <= tcpl && buy >= need) ? 'SCALE' : 'LOWLEADS';
    const unlinked = !(meta > 0) && !(a.spend > 0) && a.crm > 0;       // CRM leads but no Meta spend or leads linked to this brand (ad account not mapped)
    return Object.assign({}, a, { f: f, kind: kind, unlinked: unlinked, noTarget: !(a.target > 0), mT: mT, mB: mB, meta: meta, cpl: cpl, cplCrm: cplCrm, notInCrm: notInCrm, tcpl: tcpl, need: need, room: room, buy: buy,
                                  perDayNow: perDayNow, perDayNeed: perDayNeed });
  };
  const byBrand = aggregate_(mtd.pairRows, 'brand').map(enrich);
  const byLeader = aggregate_(mtd.pairRows, 'leader').map(enrich);
  const pairs = mtd.pairRows.map(p => enrich({ name: p.leader + ' | ' + p.brand, leader: p.leader, brand: p.brand, target: p.target, crm: p.crm,
                                               spend: p.metaSpend, budget: p.budget }));
  const fb = byBrand.filter(a => a.kind).sort((a, b) => EMAIL_CASES[a.kind].rank - EMAIL_CASES[b.kind].rank ||
    (b.f.overBy - a.f.overBy) || (b.f.gap - a.f.gap) || a.name.localeCompare(b.name));
  const shortL = byLeader.filter(a => a.f.lowLeads).sort((a, b) => b.f.gap - a.f.gap || a.name.localeCompare(b.name));
  const metL = byLeader.filter(a => a.target > 0 && !a.f.lowLeads).sort((a, b) => a.name.localeCompare(b.name));
  const shortP = pairs.filter(a => a.f.lowLeads).sort((a, b) => b.f.gap - a.f.gap || a.name.localeCompare(b.name));
  const metP = pairs.filter(a => a.target > 0 && !a.f.lowLeads).sort((a, b) => a.name.localeCompare(b.name));
  const of = k => fb.filter(a => a.kind === k);

  // ---- headline: where the month lands
  const projCrm = T.crm * tf, monthTarget = T.target * tf, gapM = monthTarget - projCrm, rate = T.crm / days;
  const needDay = left > 0 ? Math.max(monthTarget - T.crm, 0) / left : null;
  const monthBud = T.budget * bf, projSpend = T.spend * tf;
  const ach = T.target > 0 ? T.crm * 100 / T.target : null;
  const period = info.from + ' to ' + info.to;
  const nP = of('PAUSE').length, nE = of('EFFICIENCY').length, nL = of('LOWLEADS').length + of('SCALE').length;
  const headline = monthTarget > 0
    ? 'Month-end leads ~' + inr_(approx(projCrm)) + ' vs ' + inr_(approx(monthTarget)) + ' target' + (gapM > 0.5 ? ' (gap ~' + inr_(approx(gapM)) + ')' : ' (on track)')
    : 'Month-end lead projection';
  const parts = [];
  if (nP) parts.push('pause ' + nP); if (nE) parts.push('cost efficiency ' + nE); if (nL) parts.push('low leads ' + nL);
  const subject = headline + (parts.length ? ' | ' + parts.join(', ') : '') + ' | MTD ' + period;

  // ---- lead definition: CRM leads = Facebook source only; the Master brand tab counts all sources
  const chkBy = {}; (mtd.chk || []).forEach(r => { chkBy[key(r[0])] = r; });
  const ex = (fb.length ? fb : byBrand).map(a => chkBy[key(a.name)]).filter(r => r && Number(r[9]) > Number(r[8]))
    .sort((a, b) => Number(b[9]) - Number(a[9]))[0];
  const defn = 'Lead definition: CRM leads = Facebook-source leads only (' + inr_(T.crm) + ' of ' + inr_(mtd.allCounted) + ' CRM leads from all sources, MTD). ' +
    'The Master brand tab counts all sources' + (ex ? ', for example ' + esc_(ex[0]) + ': ' + inr_(ex[8]) + ' Facebook vs ' + inr_(ex[9]) + ' all sources' : '') + '. Both are right; they measure different things.';

  // ---- actions needed (action, owner, by when)
  const topLeaders = brand => pairs.filter(p => key(p.brand) === key(brand) && p.f.lowLeads).sort((a, b) => b.f.gap - a.f.gap).slice(0, 2).map(p => esc_(p.leader));
  const actions = [];
  const pause = of('PAUSE');
  if (pause.length) actions.push({ kind: 'PAUSE', due: info.duePause, owner: esc_(CFG.OWNER_SPEND),
    text: '<b>Pause or cap Meta spend.</b> The lead target is already met, so more spend buys nothing the plan needs: ' + pause.map(a => esc_(a.name) + ' (' +
      (a.budget > 0 ? Math.round(a.spend * 100 / a.budget) + '% of budget' : 'no budget') + (a.noTarget ? ', no lead target' : '') + ')').join(', ') + '.' });
  of('EFFICIENCY').forEach(a => actions.push({ kind: 'EFFICIENCY', due: info.dueFix, owner: esc_(CFG.OWNER_SPEND),
    text: '<b>' + esc_(a.name) + ':</b> over budget by ' + lakh_(a.f.overBy) + ' and short by ' + inr_(a.f.gap) + ' leads. ' +
      (a.cpl ? 'CPL ' + rs(a.cpl) + (a.tcpl ? ' vs ' + rs(a.tcpl) + ' target' : '') + (a.cplCrm ? ' (cost per CRM lead ' + rs(a.cplCrm) + ')' : '') + '. '
             : (a.cplCrm ? 'Cost per CRM lead ' + rs(a.cplCrm) + '. ' : 'No leads yet. ')) +
      'Cost-efficiency problem: review targeting, creative and landing page and bring CPL to target.' }));
  of('LOWLEADS').forEach(a => {
    const ld = topLeaders(a.name);
    const syncBig = a.notInCrm != null && a.notInCrm >= CFG.EMAIL_SYNC_GAP;      // many Meta leads never reach the CRM as Facebook leads
    const cplOk = a.cpl != null && a.tcpl != null && a.cpl <= a.tcpl;            // cost per Meta lead is within target
    const bits = [];
    if (left > 0 && a.perDayNeed != null) bits.push('needs ' + rate_(a.perDayNeed) + ' leads/day for the ' + left + ' days left (now ' + rate_(a.perDayNow) + '/day)');
    if (a.cpl) bits.push('CPL ' + rs(a.cpl) + (a.tcpl ? ' vs ' + rs(a.tcpl) + ' target' : '') + (cplOk ? ' (within target)' : ''));
    if (a.cplCrm) bits.push('cost per CRM lead ' + rs(a.cplCrm));
    if (a.meta > 0) bits.push(inr_(a.meta) + ' Meta leads vs ' + inr_(a.crm) + ' CRM leads (' + Math.round(a.notInCrm) + '% not in the CRM as Facebook leads)');
    else if (!(a.crm > 0)) bits.push('no leads yet: check tracking');
    const room = a.cplCrm ? lakh_(a.room) + ' of budget left buys about ' + inr_(a.buy) + ' CRM leads at today\'s cost per CRM lead against ' + inr_(a.need) + ' still needed' +
      (a.buy < a.need ? ', so more spend will not close the gap.' : ', but the cost per CRM lead is above target, so more spend would be inefficient.') : '';
    let fix;
    if (!(a.meta > 0) && !(a.crm > 0)) fix = 'No leads recorded: check the ad account link and tracking first.';
    else if (a.unlinked) fix = 'Meta spend and leads are not linked to this brand, so its cost cannot be judged: check the ad account mapping (Maps) first.';
    else if (syncBig && cplOk) fix = 'Cost per Meta lead is within target; the gap is leads not reaching the CRM. Fix tracking and sync first, not budget.';
    else if (syncBig) fix = 'Fix tracking and sync, and bring CPL to target (creative, targeting), not budget.';
    else if (cplOk) fix = 'The budget left cannot cover the gap: review the target or budget.';
    else fix = 'Fix creative, targeting and conversion, not budget.';
    const own = [];
    if (ld.length) own.push('Sales: ' + ld.join(', '));
    if (syncBig || a.unlinked) own.push('CRM: ' + esc_(CFG.OWNER_CRM));
    if (!a.unlinked && !(syncBig && cplOk)) own.push('Marketing: ' + esc_(CFG.OWNER_SPEND));
    actions.push({ kind: 'LOWLEADS', due: info.dueFix, owner: own.join('<br>'),
      text: '<b>' + esc_(a.name) + ':</b> short by ' + inr_(a.f.gap) + ' leads; ' + bits.join('; ') + '. ' + (room ? room + ' ' : '') + fix });
  });
  of('SCALE').forEach(a => actions.push({ kind: 'SCALE', due: info.dueFix, owner: esc_(CFG.OWNER_SPEND),
    text: '<b>' + esc_(a.name) + ':</b> short by ' + inr_(a.f.gap) + ' leads. Cost per CRM lead ' + rs(a.cplCrm) + ' is within the ' + rs(a.tcpl) + ' target and ' + lakh_(a.room) +
      ' of budget left buys about ' + inr_(a.buy) + ' CRM leads against ' + inr_(a.need) + ' needed: scale within the remaining budget.' }));

  // ---- HTML
  const th = 'style="background:#0d47a1;color:#fff;padding:6px 8px;text-align:right;font-size:12px;white-space:nowrap"';
  const thL = 'style="background:#0d47a1;color:#fff;padding:6px 8px;text-align:left;font-size:12px"';
  const td = (v, red, left_) => '<td style="padding:6px 8px;border-bottom:1px solid #e0e0e0;font-size:12px;white-space:nowrap;text-align:' + (left_ ? 'left' : 'right') +
    ';' + (red ? 'color:' + RED + ';font-weight:bold;' : '') + '">' + v + '</td>';
  const tdW = (v, bold) => '<td style="padding:6px 8px;border-bottom:1px solid #e0e0e0;font-size:12px;vertical-align:top;text-align:left;' + (bold ? 'font-weight:bold;' : '') + '">' + v + '</td>';
  const h3 = t => '<h3 style="margin:18px 0 6px;font-size:14px;color:#0d47a1">' + t + '</h3>';
  const more = (n, what) => n > 0 ? '<p style="margin:4px 0 0;font-size:12px;color:#666">+ ' + n + ' more ' + what + ': see the Leader Performance tab.</p>' : '';
  const caseLabel = a => (a.kind === 'LOWLEADS' && a.unlinked) ? 'Ad account not linked' : EMAIL_CASES[a.kind].label;
  const tagOf = a => '<span style="color:' + ((a.kind === 'LOWLEADS' && a.unlinked) ? '#455a64' : EMAIL_CASES[a.kind].color) + ';font-weight:bold">' + caseLabel(a) + '</span>';
  const cap = (list, n) => list.slice(0, n).map(a => esc_(a.name)).join(', ') + (list.length > n ? ' and ' + (list.length - n) + ' more' : '');

  const bullets = [];
  bullets.push('Run rate <b>' + inr_(rate) + '</b> leads/day over ' + days + ' days (' + inr_(T.crm) + ' so far), ' + left + ' day(s) left.' +
    (needDay != null && needDay > 0 ? ' Needed to reach the target: <b>' + inr_(needDay) + '</b>/day.' : ''));
  bullets.push('MTD: ' + inr_(T.crm) + ' of ' + inr_(T.target) + ' target' + (ach == null ? '' : ' (' + p1_(ach) + '%)') + '. This is the less important number: the month-end line above is where it lands.');
  bullets.push('Meta spend: <b>' + lakh_(T.spend) + '</b> MTD against a budget of ' + lakh_(T.budget) + (T.budget > 0 ? ' (' + p1_(T.spend * 100 / T.budget) + '%)' : '') +
    '; at this pace the month ends near <b>' + lakh_(projSpend) + '</b> against the monthly budget of ' + lakh_(monthBud) + '.');
  if (nE) bullets.push('Spending more but getting fewer leads (brands): <b>' + cap(of('EFFICIENCY'), 6) + '</b>.');
  const box = '<div style="background:#f3f6fb;border-left:4px solid ' + (gapM > 0.5 ? RED : '#2e7d32') + ';padding:10px 14px;margin:10px 0">' +
    '<div style="font-weight:bold;color:#0d47a1">Month-end projection (MTD ' + esc_(period) + ': ' + days + ' of ' + dim + ' days)</div>' +
    (monthTarget > 0 ? '<div style="font-size:18px;font-weight:bold;margin:4px 0">~' + inr_(projCrm) + ' CRM leads vs full-month target ' + inr_(monthTarget) + ' &rarr; ' +
      (gapM > 0.5 ? '<span style="color:' + RED + '">gap ~' + inr_(gapM) + '</span>' : '<span style="color:#2e7d32">on track</span>') + '</div>' : '') +
    '<ul style="margin:4px 0 4px 18px;padding:0">' + bullets.map(x => '<li style="margin:3px 0;font-size:13px">' + x + '</li>').join('') + '</ul>' +
    '<div style="font-size:11px;color:#555;margin-top:6px">' + defn + '</div></div>';

  const shownA = actions.slice(0, MAXA);
  const actHtml = h3('Actions needed') + (actions.length
    ? '<table style="border-collapse:collapse;width:100%;max-width:860px"><tr><th ' + thL + '>#</th><th ' + thL + '>Action</th><th ' + thL + '>Owner</th><th ' + thL + '>By when</th></tr>' +
      shownA.map((a, i) => '<tr>' + tdW(i + 1) + tdW(a.text) + tdW(a.owner, true) + tdW(esc_(a.due), true) + '</tr>').join('') + '</table>' +
      (actions.length > MAXA ? '<p style="margin:4px 0 0;font-size:12px;color:#666">+ ' + (actions.length - MAXA) + ' more action(s): see table 1.</p>' : '')
    : '<p style="margin:0;font-size:13px">No action needed: every brand is on or above its lead target and within budget.</p>');

  const brandTable = h3('1. Brand-wise: leads, CPL and spend') + (fb.length
    ? '<table style="border-collapse:collapse;width:100%;max-width:860px"><tr><th ' + thL + '>Brand</th><th ' + th + '>Lead Target</th><th ' + th + '>CRM Leads</th><th ' + th + '>Short by</th>' +
      '<th ' + th + '>Budget</th><th ' + th + '>Spent</th><th ' + th + '>Spent %</th><th ' + th + '>CPL (actual / target)</th><th ' + th + '>Cost / CRM lead</th><th ' + thL + '>Case</th></tr>' +
      fb.slice(0, MAX).map(a => '<tr>' + td(esc_(a.name), false, true) + td(a.target > 0 ? inr_(a.target) : '-') + td(inr_(a.crm), a.f.lowLeads) +
        td(a.f.lowLeads ? inr_(a.f.gap) : '-', a.f.lowLeads) + td(a.budget > 0 ? lakh_(a.budget) : '-') + td(lakh_(a.spend), a.f.over) +
        td(a.budget > 0 ? Math.round(a.spend * 100 / a.budget) + '%' : '-', a.f.over) +
        td((a.cpl ? rs(a.cpl) : '-') + ' / ' + (a.tcpl ? rs(a.tcpl) : '-'), a.cpl && a.tcpl && a.cpl > a.tcpl) +
        td(a.cplCrm ? rs(a.cplCrm) : '-', a.cplCrm && a.tcpl && a.cplCrm > a.tcpl) + td(tagOf(a), false, true) + '</tr>').join('') + '</table>' +
      more(fb.length - MAX, 'brands')
    : '<p style="margin:0;font-size:13px">Nothing flagged: all brands are on or above target and within budget.</p>');

  const leaderTable = h3('2. Sales Leader-wise: lead gaps (leads only)') + (shortL.length
    ? '<table style="border-collapse:collapse;width:100%;max-width:860px"><tr><th ' + thL + '>Sales Leader</th><th ' + th + '>Lead Target</th><th ' + th + '>CRM Leads</th><th ' + th + '>Short by</th>' +
      '<th ' + th + '>Achieved</th><th ' + th + '>Leads/day: needed (now)</th></tr>' +
      shortL.slice(0, MAX).map(a => '<tr>' + td(esc_(a.name), false, true) + td(inr_(a.target)) + td(inr_(a.crm), true) + td(inr_(a.f.gap), true) +
        td(p1_(a.crm * 100 / a.target) + '%', true) + td(a.perDayNeed != null && a.need > 0 ? rate_(a.perDayNeed) + ' (' + rate_(a.perDayNow) + ')' : '-') + '</tr>').join('') + '</table>' +
      more(shortL.length - MAX, 'sales leaders')
    : '<p style="margin:0;font-size:13px">All sales leaders are on or above their lead target.</p>') +
    (metL.length ? '<p style="margin:6px 0 0;font-size:12px;color:#2e7d32">Met requirement: ' + cap(metL, 12) + '.</p>' : '') +
    '<p style="margin:4px 0 0;font-size:11px;color:#777">Leader-level spend is not shown: it is the brand\'s spend split across its leaders, not the leader\'s own decision. Spend is shown at brand level (table 1).</p>';

  const pairTable = h3('3. Sales Leader x Brand: top ' + Math.min(5, shortP.length) + ' lead gaps' + (shortP.length > 5 ? ' (of ' + shortP.length + ' short)' : '')) + (shortP.length
    ? '<table style="border-collapse:collapse;width:100%;max-width:860px"><tr><th ' + thL + '>Sales Leader</th><th ' + thL + '>Brand</th><th ' + th + '>Lead Target</th><th ' + th + '>CRM Leads</th><th ' + th + '>Short by</th>' +
      '<th ' + th + '>Achieved</th><th ' + th + '>Leads/day: needed (now)</th></tr>' +
      shortP.slice(0, 5).map(a => '<tr>' + td(esc_(a.leader), false, true) + td(esc_(a.brand), false, true) + td(inr_(a.target)) + td(inr_(a.crm), true) + td(inr_(a.f.gap), true) +
        td(p1_(a.crm * 100 / a.target) + '%', true) + td(a.perDayNeed != null && a.need > 0 ? rate_(a.perDayNeed) + ' (' + rate_(a.perDayNow) + ')' : '-') + '</tr>').join('') + '</table>'
    : '<p style="margin:0;font-size:13px">No leader x brand row is short of its lead target.</p>') +
    (metP.length ? '<p style="margin:6px 0 0;font-size:12px;color:#2e7d32">Met requirement (' + metP.length + '): ' + cap(metP, 8) + '.</p>' : '');

  // ---- Lead Frequency analysis (MTD, unique phone numbers): brand-wise and sales leader-wise, with lead quality. Same analysis as the Lead Frequency Dashboard tab.
  const fq = info.freq, FV = fq ? lfView_(fq) : null;
  const fqAll = FV && FV.all.pct != null ? FV.all.pct : 0;
  const pq = v => v == null ? '-' : p1_(v) + '%';
  const qd = d => d == null ? '-' : (d >= 0 ? '+' : '') + p1_(d);
  const tdc = (v, color) => '<td style="padding:6px 8px;border-bottom:1px solid #e0e0e0;font-size:12px;white-space:nowrap;text-align:right;color:' + color + ';font-weight:bold">' + v + '</td>';
  const fqMore = (n, what) => n > 0 ? '<p style="margin:4px 0 0;font-size:12px;color:#666">+ ' + n + ' more ' + what + ': see the ' + esc_(CFG.LF_TAB) + ' tab.</p>' : '';
  const dqColor = d => d == null ? '#555' : (d < -1 ? RED : (d > 1 ? '#2e7d32' : '#555'));
  const histTxt = fq ? Object.keys(fq.hist).map(Number).filter(n => n > 1).sort((a, b) => a - b).map(n => inr_(fq.hist[n]) + ' came for ' + n + ' brands').join(', ') : '';
  const fqSummary = FV
    ? 'Unique phone numbers (MTD): <b>' + inr_(FV.all.uniq) + '</b>. Came for one brand only: ' + inr_(FV.all.uniq - FV.all.multi) + '. Came for 2 or more brands: <b>' + inr_(FV.all.multi) + ' (' + pq(FV.all.pct) + ')</b>' +
      (histTxt ? ' (' + histTxt + ')' : '') + '.' + (FV.all.dq != null ? ' Lead Quality: repeat leads <b>' + pq(FV.all.qmp) + '</b> vs single-brand leads <b>' + pq(FV.all.q1p) + '</b> (' + qd(FV.all.dq) + ' pts).' : '')
    : 'Lead Frequency analysis is not available: ' + esc_(info.freqNote || 'no lead id found') + '.';
  const fqIns = FV ? FV.insights.slice(0, 9) : [];
  const fqBrands = FV ? FV.brands.slice(0, MAX) : [], fqLeaders = FV ? FV.leaders.slice(0, MAX) : [], fqBands = FV ? FV.bands.filter(b => b.n > 0) : [];
  const fqPairs = FV ? FV.pairs.slice(0, 5) : [], fqLb = FV ? FV.lb.filter(x => x.multi > 0).slice(0, 5) : [];
  const fqTab = (head, body) => '<table style="border-collapse:collapse;width:100%;max-width:860px"><tr>' + head + '</tr>' + body + '</table>';
  const freqTable = h3('4. Lead Frequency analysis: the same phone number coming for different brands, with lead quality (MTD)') +
    '<p style="margin:0 0 6px;font-size:12px;color:#37474f">' + fqSummary + '</p>' +
    (fqIns.length ? '<ul style="margin:4px 0 8px 18px;padding:0">' + fqIns.map(x => '<li style="margin:3px 0;font-size:12px;color:' + x.c + '">' + esc_(x.t) + '</li>').join('') + '</ul>' : '') +
    (fqBands.length ? '<p style="margin:8px 0 3px;font-size:12px;font-weight:bold;color:#0d47a1">4a. By Lead Frequency (number of brands a lead came for)</p>' +
      fqTab('<th ' + thL + '>Brands the lead came for</th><th ' + th + '>Lead-brand entries</th><th ' + th + '>Share %</th><th ' + th + '>Quality leads</th><th ' + th + '>Quality %</th>',
        fqBands.map(b => '<tr>' + td(b.label, false, true) + td(inr_(b.n)) + td(pq(b.share)) + td(b.qp == null ? '-' : inr_(b.q)) + td(pq(b.qp)) + '</tr>').join('')) : '') +
    (fqBrands.length ? '<p style="margin:10px 0 3px;font-size:12px;font-weight:bold;color:#0d47a1">4b. Brand-wise Lead Frequency and lead quality</p>' +
      fqTab('<th ' + thL + '>Brand</th><th ' + th + '>Unique leads</th><th ' + th + '>Repeat leads</th><th ' + th + '>Repeat %</th><th ' + th + '>2 / 3 / 4+ brands</th><th ' + th + '>Avg brands / lead</th>' +
        '<th ' + th + '>Quality % (all)</th><th ' + th + '>Quality % single</th><th ' + th + '>Quality % repeat</th><th ' + th + '>Repeat - single (pts)</th><th ' + th + '>FTD repeat</th><th ' + thL + '>Also came for (top 3)</th>',
        fqBrands.map(a => '<tr>' + td(esc_(a.name), false, true) + td(inr_(a.uniq)) + td(inr_(a.multi), a.pct > fqAll) + td(pq(a.pct), a.pct > fqAll) + td(inr_(a.n2) + ' / ' + inr_(a.n3) + ' / ' + inr_(a.n4)) +
          td(a.avg.toFixed(2)) + td(pq(a.qp)) + td(pq(a.q1p)) + td(pq(a.qmp)) + tdc(qd(a.dq), dqColor(a.dq)) + td(inr_(a.fM)) +
          td(a.top.length ? a.top.slice(0, 3).map(p => esc_(p.name) + ' (' + inr_(p.n) + ')').join(', ') : '-', false, true) + '</tr>').join('')) +
      fqMore(FV.brands.length - fqBrands.length, 'brands') : '') +
    (fqLeaders.length ? '<p style="margin:10px 0 3px;font-size:12px;font-weight:bold;color:#0d47a1">4c. Sales Leader-wise Lead Frequency and lead quality</p>' +
      fqTab('<th ' + thL + '>Sales Leader</th><th ' + th + '>Unique leads</th><th ' + th + '>Repeat leads</th><th ' + th + '>Repeat %</th><th ' + th + '>Avg brands / lead</th><th ' + th + '>Quality % (all)</th>' +
        '<th ' + th + '>Quality % single</th><th ' + th + '>Quality % repeat</th><th ' + th + '>Repeat - single (pts)</th>',
        fqLeaders.map(a => '<tr>' + td(esc_(a.name), false, true) + td(inr_(a.uniq)) + td(inr_(a.multi), a.pct > fqAll) + td(pq(a.pct), a.pct > fqAll) + td(a.avg.toFixed(2)) + td(pq(a.qp)) + td(pq(a.q1p)) + td(pq(a.qmp)) +
          tdc(qd(a.dq), dqColor(a.dq)) + '</tr>').join('')) + fqMore(FV.leaders.length - fqLeaders.length, 'sales leaders') : '') +
    (fqLb.length ? '<p style="margin:10px 0 3px;font-size:12px;font-weight:bold;color:#0d47a1">4d. Sales Leader x Brand: biggest repeat-lead pools</p>' +
      fqTab('<th ' + thL + '>Sales Leader</th><th ' + thL + '>Brand</th><th ' + th + '>Unique leads</th><th ' + th + '>Repeat leads</th><th ' + th + '>Repeat %</th><th ' + th + '>Quality % repeat</th><th ' + th + '>Quality % single</th>',
        fqLb.map(a => '<tr>' + td(esc_(a.leader), false, true) + td(esc_(a.brand), false, true) + td(inr_(a.uniq)) + td(inr_(a.multi)) + td(pq(a.pct), a.pct > fqAll) + td(pq(a.qmp)) + td(pq(a.q1p)) + '</tr>').join('')) : '') +
    (fqPairs.length ? '<p style="margin:10px 0 3px;font-size:12px;font-weight:bold;color:#0d47a1">4e. Most shared audiences (brand pairs)</p>' +
      fqTab('<th ' + thL + '>Brand pair</th><th ' + th + '>Leads in both</th><th ' + th + '>% of first brand\'s leads</th>',
        fqPairs.map(p => '<tr>' + td(esc_(p.a) + ' + ' + esc_(p.b), false, true) + td(inr_(p.n)) + td(pq(p.share)) + '</tr>').join('')) : '') +
    (FV ? '<p style="margin:6px 0 0;font-size:11px;color:#777">Lead Frequency = number of different brands a unique phone number (last 10 digits of the TAT Source Sheet lead id) came for; a repeat lead has 2 or more. A repeat lead is counted under each of its brands in 4b, so brand rows add up to more than the unique total; 4c counts a phone once per Sales Leader. Quality % = Quality leads x 100 / leads (Status in the Quality list). Red = repeat % above the overall ' + pq(fqAll) + ' or repeat leads weaker than single-brand leads. Leads with no phone number are not counted. Charts, the brand matrix and the daily trend are on the "' + esc_(CFG.LF_TAB) + '" tab.</p>' : '');
  const freqText = '\n\n4. Lead Frequency analysis (same phone number for different brands, with lead quality, MTD)\n ' + strip(fqSummary) +
    (fqIns.length ? '\n' + fqIns.map(x => ' * ' + x.t).join('\n') : '') +
    (fqBands.length ? '\n By Lead Frequency:\n' + fqBands.map(b => ' - ' + b.label + ': ' + inr_(b.n) + ' entries (' + pq(b.share) + '), Quality ' + pq(b.qp)).join('\n') : '') +
    (fqBrands.length ? '\n By brand:\n' + fqBrands.map(a => ' - ' + a.name + ': ' + inr_(a.uniq) + ' unique, ' + inr_(a.multi) + ' repeat (' + pq(a.pct) + '), 2/3/4+ brands ' + inr_(a.n2) + '/' + inr_(a.n3) + '/' + inr_(a.n4) +
      ', Quality all ' + pq(a.qp) + ', single ' + pq(a.q1p) + ', repeat ' + pq(a.qmp) + (a.top.length ? '; also came for ' + a.top.slice(0, 3).map(p => p.name + ' (' + inr_(p.n) + ')').join(', ') : '')).join('\n') : '') +
    (fqLeaders.length ? '\n By Sales Leader:\n' + fqLeaders.map(a => ' - ' + a.name + ': ' + inr_(a.uniq) + ' unique, ' + inr_(a.multi) + ' repeat (' + pq(a.pct) + '), Quality all ' + pq(a.qp) + ', single ' + pq(a.q1p) + ', repeat ' + pq(a.qmp)).join('\n') : '') +
    (fqLb.length ? '\n Biggest Sales Leader x Brand repeat pools:\n' + fqLb.map(a => ' - ' + a.leader + ' | ' + a.brand + ': ' + inr_(a.multi) + ' repeat of ' + inr_(a.uniq) + ' (' + pq(a.pct) + ')').join('\n') : '') +
    (fqPairs.length ? '\n Most shared audiences:\n' + fqPairs.map(p => ' - ' + p.a + ' + ' + p.b + ': ' + inr_(p.n) + ' leads').join('\n') : '');

  const html =
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#222;line-height:1.5;max-width:880px">' +
    '<p>Dear Team,</p><p>Here is where the month lands and what needs to be done.</p>' + box + actHtml + brandTable + leaderTable + pairTable + freqTable +
    '<p style="font-size:11px;color:#777;margin:14px 0 0">How to read: Pause = over the MTD budget with the lead target already met. Cost efficiency = over the MTD budget and short on leads. ' +
    'Fix conversion, tracking, creative = short on leads and CPL above target (or the budget left cannot close the gap). Budget can close the gap = CPL within target and the budget left buys the missing leads. Ad account not linked = CRM leads but no Meta spend or leads linked to the brand (check the mapping). ' +
    'Month figures = MTD scaled to the days in the month; target CPL = monthly budget / monthly lead target; CPL = Meta spend / Meta leads (as in the Master; Meta counts all lead sources); cost per CRM lead = Meta spend / CRM (Facebook) leads. ' +
    'Source: SALES LEADER_BRAND_PERFORMANCE (Master PM Report v5 and EBG Ad Accounts).</p>' +
    '<p style="margin-top:16px">Best Regards,<br>CRM Team</p></div>';

  // ---- plain text version (for mail apps that do not show HTML)
  const tline = a => ' - ' + a.name + ': leads ' + inr_(a.crm) + ' of ' + inr_(a.target) + ' (short ' + inr_(a.f.gap) + ')';
  const text = 'Dear Team,\n\nHere is where the month lands and what needs to be done.\n\n' +
    (monthTarget > 0 ? 'Month-end projection: ~' + inr_(projCrm) + ' CRM leads vs full-month target ' + inr_(monthTarget) + (gapM > 0.5 ? ' (gap ~' + inr_(gapM) + ')' : ' (on track)') + '\n' : '') +
    bullets.map(x => ' * ' + strip(x)).join('\n') + '\n' + strip(defn) +
    '\n\nACTIONS NEEDED\n' + (actions.length ? shownA.map((a, i) => (i + 1) + '. ' + strip(a.text) + '\n   Owner: ' + strip(a.owner) + ' | By when: ' + a.due).join('\n') : ' - None') +
    '\n\n1. Brand-wise\n' + (fb.length ? fb.slice(0, MAX).map(a => ' - ' + a.name + ': ' + caseLabel(a) + ' | leads ' + inr_(a.crm) + ' of ' + inr_(a.target) + ', spent ' + lakh_(a.spend) +
      ' of ' + lakh_(a.budget) + ', CPL ' + (a.cpl ? rs(a.cpl) : '-') + ' / ' + (a.tcpl ? rs(a.tcpl) : '-') + ', cost per CRM lead ' + (a.cplCrm ? rs(a.cplCrm) : '-')).join('\n') : ' - Nothing flagged') +
    '\n\n2. Sales Leader-wise (leads only)\n' + (shortL.length ? shortL.slice(0, MAX).map(tline).join('\n') : ' - None short') + (metL.length ? '\n Met requirement: ' + cap(metL, 12) : '') +
    '\n\n3. Sales Leader x Brand: top lead gaps\n' + (shortP.length ? shortP.slice(0, 5).map(tline).join('\n') : ' - None short') + (metP.length ? '\n Met requirement (' + metP.length + '): ' + cap(metP, 8) : '') + freqText +
    '\n\nBest Regards,\nCRM Team';

  const summary = nP + ' to pause, ' + nE + ' cost-efficiency, ' + nL + ' low-leads brand(s)';
  return { subject: subject, html: html, text: text, summary: summary,
           data: { brands: fb, leaders: shortL, pairs: shortP.slice(0, 5), pairsMet: metP, leadersMet: metL, actions: actions, totals: T,
                   projection: { crm: projCrm, target: monthTarget, gap: gapM, spend: projSpend, budget: monthBud, needDay: needDay } } };
}

/* ------------------------------ data loading ------------------------------ */

function loadContext_(withFreq) {
  const master = SpreadsheetApp.openById(CFG.MASTER_ID);
  const tz = master.getSpreadsheetTimeZone();
  const fmt = (d, f) => Utilities.formatDate(d, tz, f);

  // Settings: report date, MTD days, budget divisor, excluded/hidden brands
  const st = master.getSheetByName('Settings').getRange('A1:B52').getValues();
  const S = r => st[r - 1][1];
  const reportDate = S(6);
  const days = Number(S(11));          // "MTD target days (auto)": the Master's own day count
  const divisor = Number(S(14)) || 30; // monthly budget -> daily budget
  if (!(reportDate instanceof Date) || !(days > 0)) {
    throw new Error('Master > Settings B6 (report date) or B11 (MTD days) is not valid. Open the Master and check Settings.');
  }
  const hidden = new Set(list_(S(47)).concat(list_(S(50))));

  // Maps: Meta ad accounts -> brand, shared ad accounts
  const maps = master.getSheetByName('Maps').getRange('A5:X400').getValues();
  const acctBrand = {}, acctNames = {};
  const sharedAcc = new Set(), sharedBrands = new Set(), sharedDef = {};
  maps.forEach(r => {
    if (norm_(r[0]) === 'meta' && clean_(r[1])) {
      acctBrand[norm_(r[1])] = clean_(r[2]);
      (acctNames[norm_(r[2])] = acctNames[norm_(r[2])] || []).push(clean_(r[1]));
    }
    if (clean_(r[22])) {
      sharedAcc.add(norm_(r[22]));
      sharedDef[norm_(r[22])] = clean_(r[23]).split(',').map(clean_).filter(Boolean);   // brands sharing this ad account
      list_(r[23]).forEach(b => sharedBrands.add(b));
    }
  });

  // Prep_Req: A Report Leader, C Report Brand, E Leads/Day, F Monthly Budget, G FTD target, H MTD target, J On Brand/Leader tabs
  const prep = master.getSheetByName('Prep_Req').getRange('A2:J400').getValues();

  // CRM_Dump: A Status, F Lead Source. Prep_Leads (row-aligned): A Report Brand, B Report Leader, I In MTD, J In FTD
  const crmSheet = master.getSheetByName('CRM_Dump');
  const nRows = Math.max(crmSheet.getLastRow() - 1, 0);
  let stCol = [], srcCol = [], pl = [];
  if (nRows > 0) {
    stCol  = crmSheet.getRange(2, 1, nRows, 1).getValues();
    srcCol = crmSheet.getRange(2, 6, nRows, 1).getValues();
    pl     = master.getSheetByName('Prep_Leads').getRange(2, 1, nRows, 10).getValues();
  }

  // Manual_Spend: A brand, B FTD date, C FTD leads, D FTD CPL, E MTD date, F MTD leads, G MTD CPL
  const manualRows = master.getSheetByName('Manual_Spend').getRange('A2:G60').getValues();

  // "FTD" is normally yesterday; EBG's Yesterday / This Month tabs are built on yesterday too
  const yesterday = fmt(new Date(Date.now() - 24 * 3600 * 1000), 'yyyy-MM-dd');

  const ctx = {
    master: master, ebgBook: SpreadsheetApp.openById(CFG.EBG_ID), fmt: fmt,
    reportDate: reportDate, days: days, divisor: divisor, hidden: hidden,
    acctBrand: acctBrand, acctNames: acctNames, sharedAcc: sharedAcc, sharedBrands: sharedBrands, sharedDef: sharedDef,
    leadFreq: { ok: false, note: 'not requested' }, prep: prep, nRows: nRows, stCol: stCol, srcCol: srcCol, pl: pl, manualRows: manualRows,
    ydayOk: fmt(reportDate, 'yyyy-MM-dd') === yesterday,
    exLead: new Set(CFG.EXCLUDE_LEADERS.map(norm_)),
    incSrc: new Set(CFG.CRM_SOURCES.map(norm_)),
    qualSet: new Set(CFG.QUALITY_STATUSES.map(normStatus_))
  };
  if (withFreq) ctx.leadFreq = leadFreqFromTat_(ctx);      // Lead Frequency needs the TAT Source Sheet; only the refresh buttons ask for it
  return ctx;
}

/**
 * Lead Frequency (from the Daily Brand-Wise TAT Source Sheet > Source Data).
 * A lead is identified by the phone number in 'Unique lead ID' (the part before the _; last 10 digits), or an e-mail if the column holds one.
 * The brands of a lead = the different report brands that phone number appears under in the whole Source Data tab.
 * For each period (MTD = 1st to the report date, FTD = the report date) every unique lead that sits under 2 or more brands is counted once against its
 * Leader x Brand x Lead Source. Returns { ok, MTD: {'leader|brand': {source: n}}, FTD: {...}, analysis }; ok = false (with a note) if the sheet or column is missing.
 * analysis = raw counts for the Lead Frequency Dashboard tab and the e-mail (brands, leaders, leader x brand, frequency bands, days), with lead Quality from the TAT sheet Status column.
 */
function leadFreqFromTat_(ctx) {
  try {
    const set = mtmSettings_(ctx);
    const book = SpreadsheetApp.openById(MTM.TAT_SHEET_ID);
    const sh = book.getSheetByName(MTM.TAT_TAB);
    if (!sh || sh.getLastRow() < 2) return { ok: false, note: 'the TAT Source Sheet tab "' + MTM.TAT_TAB + '" has no data' };
    const nRows = sh.getLastRow() - 1, tz = book.getSpreadsheetTimeZone();
    const header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(norm_);
    const want = CFG.LEAD_ID_HEADERS.map(norm_);
    const idCols = [];
    header.forEach((h, i) => { if (want.indexOf(h) >= 0) idCols.push(i); });
    if (!idCols.length) return { ok: false, note: 'no "' + CFG.LEAD_ID_HEADERS.join('" / "') + '" column in the TAT Source Sheet' };
    const colOf = n => header.indexOf(norm_(n));
    const need = ['Brand', 'Created On', 'Assignee emailid', 'Lead Source'];
    for (let j = 0; j < need.length; j++) if (colOf(need[j]) < 0) return { ok: false, note: 'column "' + need[j] + '" is missing in the TAT Source Sheet' };
    const read = c => sh.getRange(2, c + 1, nRows, 1).getValues();
    const ids = idCols.map(read), cBrand = read(colOf('Brand')), cMail = read(colOf('Assignee emailid')),
          cSrc = read(colOf('Lead Source')), cCreated = read(colOf('Created On'));
    const cStat = colOf('Status') >= 0 ? read(colOf('Status')) : null;       // optional: needed for the Quality % of the Lead Frequency Dashboard
    const keyOf = i => {
      for (let j = 0; j < ids.length; j++) {
        const s = clean_(ids[j][i][0]);
        if (!s) continue;
        if (s.indexOf('@') >= 0) return 'e:' + s.toLowerCase();
        const dg = s.split('_')[0].replace(/\D/g, '');
        if (dg.length >= 10) return 'p:' + dg.slice(-10);        // last 10 digits: +91 / 0 prefixes do not matter
      }
      return '';
    };
    const wall = d => {
      const s = Utilities.formatDate(d, tz, 'yyyy-MM-dd HH:mm:ss');
      return Date.UTC(+s.substr(0, 4), +s.substr(5, 2) - 1, +s.substr(8, 2), +s.substr(11, 2), +s.substr(14, 2), +s.substr(17, 2));
    };
    // Meta leads per Sales Leader: a Meta lead = a row with a Facebook Lead ID or Facebook Ad Set ID, or with Lead Source Facebook (counted per row, like the CRM column)
    const iF = colOf('Facebook Lead ID'), iA = colOf('Facebook Ad Set ID');
    const cFL = iF >= 0 ? read(iF) : null, cFA = iA >= 0 ? read(iA) : null;
    const isMeta = i => (cFL && clean_(cFL[i][0]) !== '') || (cFA && clean_(cFA[i][0]) !== '') || canonSource_(cSrc[i][0]) === 'Facebook';
    const meta = { MTD: {}, FTD: {} };
    const addMeta = (o, leader, brand) => {
      const pk = norm_(leader) + '|' + norm_(brand);
      (o[pk] = o[pk] || { leader: leader, brand: brand, n: 0 }).n++;
    };
    const brandsOf = {}, rows = [];
    for (let i = 0; i < nRows; i++) {
      const k = keyOf(i);
      const brand = mtmBrand_(set, cBrand[i][0]);
      const okBrand = brand !== 'Unattributed' && !ctx.hidden.has(norm_(brand));
      if (k && okBrand) (brandsOf[k] = brandsOf[k] || {})[norm_(brand)] = brand;
      const cd = cCreated[i][0];
      if (!okBrand || !(cd instanceof Date)) continue;
      const w = wall(cd);
      if (w < set.loWall || w >= set.hiWall) continue;
      const leader = mtmLeader_(set, cMail[i][0]);
      if (ctx.exLead.has(norm_(leader))) continue;
      if (isMeta(i)) { addMeta(meta.MTD, leader, brand); if (w >= set.hiWall - MTM_DAY) addMeta(meta.FTD, leader, brand); }
      if (!k) continue;
      rows.push({ k: k, leader: leader, brand: brand, src: canonSource_(cSrc[i][0]), w: w, q: cStat ? ctx.qualSet.has(normStatus_(cStat[i][0])) : false });
    }
    const out = { ok: true, MTD: {}, FTD: {}, meta: meta };
    const add = (o, r) => { const pk = norm_(r.leader) + '|' + norm_(r.brand); const m = o[pk] || (o[pk] = {}); m[r.src] = (m[r.src] || 0) + 1; };
    const seenM = {}, seenF = {};                                    // each unique phone / e-mail counts once per Leader x Brand x Lead Source
    rows.forEach(r => {
      if (Object.keys(brandsOf[r.k]).length < 2) return;           // generated for one brand only
      const u = r.k + '|' + norm_(r.leader) + '|' + norm_(r.brand) + '|' + r.src;
      if (!seenM[u]) { seenM[u] = true; add(out.MTD, r); }
      if (r.w >= set.hiWall - MTM_DAY && !seenF[u]) { seenF[u] = true; add(out.FTD, r); }
    });
    // ---- analysis (MTD, unique phone numbers). Frequency of a lead = number of different brands its phone number came for.
    //      Quality = the lead's Status (TAT Source Sheet) is in CFG.QUALITY_STATUSES. A lead-brand entry is Quality if any of its rows is Quality.
    const an = { qOk: !!cStat, brands: {}, leaders: {}, lb: {}, bands: {}, days: {}, hist: {},
                 uniq: 0, multi: 0, ftdUniq: 0, ftdMulti: 0, units: 0, uq: 0, ru: 0, rq: 0 };
    const qPB = {}, qPL = {}, qPLB = {}, qPD = {};
    rows.forEach(r => {
      if (!r.q) return;
      const bk0 = norm_(r.brand), lk0 = norm_(r.leader);
      qPB[r.k + '|' + bk0] = 1; qPL[r.k + '|' + lk0] = 1; qPLB[r.k + '|' + lk0 + '|' + bk0] = 1; qPD[r.k + '|' + Math.floor(r.w / MTM_DAY)] = 1;
    });
    const seenB = {}, seenBF = {}, seenK = {}, seenKF = {}, seenL = {}, seenLB = {}, seenD = {};
    const bump = (x, rep, q, nb) => { x.uniq++; x.sumN += nb; x.q += q; if (rep) { x.multi++; x.qm += q; } };
    rows.forEach(r => {
      const bk = norm_(r.brand), lk = norm_(r.leader), names = brandsOf[r.k], nb = Object.keys(names).length, rep = nb > 1;
      const day = Math.floor(r.w / MTM_DAY), inF = r.w >= set.hiWall - MTM_DAY;
      const ub = r.k + '|' + bk;
      const a = an.brands[bk] || (an.brands[bk] = { name: r.brand, uniq: 0, n1: 0, n2: 0, n3: 0, n4: 0, multi: 0, sumN: 0, q: 0, qm: 0, fU: 0, fM: 0, pairs: {} });
      if (!seenB[ub]) {
        seenB[ub] = true;
        const q = qPB[ub] ? 1 : 0;
        bump(a, rep, q, nb);
        if (nb === 1) a.n1++; else if (nb === 2) a.n2++; else if (nb === 3) a.n3++; else a.n4++;
        if (rep) Object.keys(names).forEach(o => { if (o !== bk) { const p = a.pairs[o] || (a.pairs[o] = { name: names[o], n: 0 }); p.n++; } });
        const bd = an.bands[Math.min(nb, 4)] || (an.bands[Math.min(nb, 4)] = { n: 0, q: 0 });
        bd.n++; bd.q += q;
        an.units++; an.uq += q; if (rep) { an.ru++; an.rq += q; }
      }
      if (inF && !seenBF[ub]) { seenBF[ub] = true; a.fU++; if (rep) a.fM++; }
      if (!seenK[r.k]) { seenK[r.k] = true; an.uniq++; if (rep) an.multi++; an.hist[nb] = (an.hist[nb] || 0) + 1; }
      if (inF && !seenKF[r.k]) { seenKF[r.k] = true; an.ftdUniq++; if (rep) an.ftdMulti++; }
      const ul = r.k + '|' + lk;
      if (!seenL[ul]) {
        seenL[ul] = true;
        const l = an.leaders[lk] || (an.leaders[lk] = { name: r.leader, uniq: 0, multi: 0, sumN: 0, q: 0, qm: 0 });
        bump(l, rep, qPL[ul] ? 1 : 0, nb);
      }
      const ulb = ul + '|' + bk;
      if (!seenLB[ulb]) {
        seenLB[ulb] = true;
        const x = an.lb[lk + '|' + bk] || (an.lb[lk + '|' + bk] = { leader: r.leader, brand: r.brand, uniq: 0, multi: 0, sumN: 0, q: 0, qm: 0 });
        bump(x, rep, qPLB[ulb] ? 1 : 0, nb);
      }
      const ud = r.k + '|' + day;
      if (!seenD[ud]) {
        seenD[ud] = true;
        const d = an.days[day] || (an.days[day] = { label: Utilities.formatDate(new Date(day * MTM_DAY), 'UTC', 'd MMM'), uniq: 0, multi: 0, sumN: 0, q: 0, qm: 0 });
        bump(d, rep, qPD[ud] ? 1 : 0, nb);
      }
    });
    out.analysis = an;
    return out;
  } catch (e) {
    return { ok: false, note: String(e && e.message || e) };
  }
}

/* ------------------------------ one period (MTD or FTD) ------------------------------ */

function computePeriod_(ctx, P) {
  const clean = clean_, norm = norm_;
  const { master, fmt, reportDate, days, divisor, hidden, exLead, incSrc, qualSet } = ctx;
  const budgetMult = P.key === 'MTD' ? days / divisor : 1 / divisor;   // monthly budget -> budget for the period

  // ---- Lead target and budget per Leader x Brand: Master > Prep_Req
  const pairMap = {};
  let monthlyBudgetTotal = 0;
  ctx.prep.forEach(r => {
    const leader = clean(r[0]), brand0 = clean(r[2]);
    if (!leader || !brand0) return;
    if (exLead.has(norm(leader))) return;                   // excluded leader (e.g. Unassigned)
    if (r[9] !== '' && Number(r[9]) === 0) return;          // brand hidden on Brand/Leader tabs (e.g. Kabego)
    const brand = BRAND_FIX[norm(brand0)] || brand0;
    if (hidden.has(norm(brand))) return;
    const target = Number(r[P.targetIdx]) || 0, perDay = Number(r[4]) || 0, budget = Number(r[5]) || 0;
    if (!target && !perDay && !budget) return;
    const key = norm(leader) + '|' + norm(brand);
    if (!pairMap[key]) pairMap[key] = newPair_(leader, brand);
    pairMap[key].target        += target;
    pairMap[key].perDay        += perDay;
    pairMap[key].monthlyBudget += budget;
    monthlyBudgetTotal         += budget;
  });

  // ---- CRM leads for the period. Every lead in the period is counted per leader and source (for the check against
  //      the Master's Leader wise tab); only CRM_SOURCES of non-excluded leaders go into the table,
  //      split into "quality" (Status in QUALITY_STATUSES) and the rest.
  const leaderAll = {};
  const srcTotals = zeroSrc_();
  let allCounted = 0, leftOutSource = 0, leftOutLeader = 0;
  for (let i = 0; i < ctx.nRows; i++) {
    const row = ctx.pl[i];
    if (Number(row[P.flagIdx]) !== 1) continue;              // not in this period / not counted
    const leader = clean(row[1]), brand0 = clean(row[0]);
    if (!leader || !brand0) continue;
    const brand = BRAND_FIX[norm(brand0)] || brand0;
    if (hidden.has(norm(brand))) continue;
    const s = canonSource_(ctx.srcCol[i][0]);
    const lk = norm(leader);
    const la = leaderAll[lk] || (leaderAll[lk] = { name: leader, total: 0, src: zeroSrc_() });
    la.total++; la.src[s]++; allCounted++; srcTotals[s]++;
    if (!incSrc.has(norm(s))) { leftOutSource++; continue; }   // other lead sources are not shown
    if (exLead.has(lk)) { leftOutLeader++; continue; }         // excluded leader (e.g. Unassigned)
    const key = lk + '|' + norm(brand);
    if (!pairMap[key]) pairMap[key] = newPair_(leader, brand);
    const p = pairMap[key];
    p.src[s]++;
    p.crm++;
    if (qualSet.has(normStatus_(ctx.stCol[i][0]))) { p.qsrc[s]++; p.quality++; }
  }
  // ---- Meta leads per Leader x Brand (TAT Source Sheet): only the leader's own Meta-platform leads
  const tatMeta = CFG.META_BY_LEADER && ctx.leadFreq.ok && ctx.leadFreq.meta ? ctx.leadFreq.meta[P.key] : null;
  if (tatMeta) Object.keys(tatMeta).forEach(pk => {
    const x = tatMeta[pk];
    if (!pairMap[pk]) pairMap[pk] = newPair_(x.leader, x.brand);
    pairMap[pk].metaN = x.n;
  });
  const pairs = Object.keys(pairMap).map(k => pairMap[k]);
  if (ctx.leadFreq.ok) pairs.forEach(p => {                  // Lead Frequency: leads also generated for another brand (TAT Source Sheet), never more than the row's CRM leads
    const f = (ctx.leadFreq[P.key] || {})[norm(p.leader) + '|' + norm(p.brand)] || {};
    SOURCES.forEach(s => { p.fsrc[s] = Math.min(f[s] || 0, p.src[s]); });
  });
  const crmOnlyPairs = pairs.filter(p => p.crm > 0 && !p.perDay && !p.target && !p.monthlyBudget).length;

  // ---- Master Brand wise tab: B brand, E target, R Spend, S Meta Leads, U CRM Leads (checks, MASTER source)
  const bw = master.getSheetByName(P.brandTab).getRange('A5:AB80').getValues();
  const meta = {}, metaOrder = [];
  let masterTotal = { target: 0, spend: 0, leads: 0 };
  for (const r of bw) {
    const b = clean(r[1]);
    if (!b) continue;
    if (norm(b) === 'total') { masterTotal = { target: Number(r[4]) || 0, spend: Number(r[17]) || 0, leads: Number(r[18]) || 0 }; break; }
    meta[norm(b)] = { name: b, spend: Number(r[17]) || 0, leads: Number(r[18]) || 0, crm: Number(r[20]) || 0 };
    metaOrder.push(norm(b));
  }

  // ---- EBG tab for the period: B account, F spend, G leads. Grouped to brands through Maps.
  //      The shared ad account (Acer + Realty) is split with the Master's Manual_Spend entry for the period.
  const manual = {};
  if (CFG.SHARED_SPLIT === 'MANUAL') {
    ctx.manualRows.forEach(r => {
      const b = clean(r[0]);
      const d = r[P.mDate];
      if (!b || !(d instanceof Date) || fmt(d, 'yyyy-MM-dd') !== fmt(reportDate, 'yyyy-MM-dd')) return;
      const ld = Number(r[P.mLeads]) || 0, cpl = Number(r[P.mCpl]) || 0;
      if (ld > 0) manual[norm(b)] = { leads: ld, spend: ld * cpl };
    });
  }
  const ebg = ctx.ebgBook.getSheetByName(P.ebgTab);
  const ebgBrand = {}, splitNotes = [];
  const nameOf = (bk, raw) => (meta[bk] || {}).name || raw;
  const addBrand = (bn, sp, ld) => {
    const bk = norm(bn);
    if (hidden.has(bk)) return;
    ebgBrand[bk] = ebgBrand[bk] || { name: nameOf(bk, bn), spend: 0, leads: 0 };
    ebgBrand[bk].spend += sp; ebgBrand[bk].leads += ld;
  };
  const shared = { spend: 0, leads: 0 }, other = { spend: 0, leads: 0 }, total = { spend: 0, leads: 0 };
  const otherNames = [];
  if (ebg.getLastRow() >= 4) {
    ebg.getRange(4, 2, ebg.getLastRow() - 3, 6).getValues().forEach(r => {   // B:G
      const name = clean(r[0]);
      if (!name || norm(name) === 'total') return;
      const sp = Number(r[4]) || 0, ld = Number(r[5]) || 0, k = norm(name);
      total.spend += sp; total.leads += ld;
      if (ctx.sharedAcc.has(k)) {
        shared.spend += sp; shared.leads += ld;
        const defs = ctx.sharedDef[k] || [];
        const manualBrands = defs.filter(d => manual[norm(d)]);
        if (manualBrands.length) {
          let remL = ld, remS = sp;
          manualBrands.forEach(d => {
            const m = manual[norm(d)];
            const l = Math.min(m.leads, remL), s = Math.min(m.spend, remS);
            addBrand(d, s, l); remL -= l; remS -= s;
            splitNotes.push(nameOf(norm(d), d) + ' ' + l + ' leads');
          });
          const rest = defs.filter(d => !manual[norm(d)]);
          const mainName = ctx.acctBrand[k] || '';
          const target = rest.find(d => norm(d) === norm(mainName)) || rest[0] || mainName;
          if (target) { addBrand(target, remS, remL); splitNotes.push(nameOf(norm(target), target) + ' ' + remL + ' leads'); }
        } else if (ctx.acctBrand[k]) {
          addBrand(ctx.acctBrand[k], sp, ld);
          splitNotes.push((CFG.SHARED_SPLIT === 'MAPS' ? 'whole account to ' : 'no Manual_Spend entry for the report date: all to ') + ctx.acctBrand[k]);
        }
        return;
      }
      if (!ctx.acctBrand[k]) { other.spend += sp; other.leads += ld; otherNames.push(name); return; }
      addBrand(ctx.acctBrand[k], sp, ld);
    });
  }
  Object.keys(ebgBrand).forEach(k => { if (metaOrder.indexOf(k) < 0) metaOrder.push(k); });

  // ---- Meta leads (EBG column G) and spend (EBG column F) used per brand
  const metaUsed = {};
  metaOrder.forEach(k => {
    const m = meta[k] || { name: (ebgBrand[k] || {}).name || k, spend: 0, leads: 0, crm: 0 };
    const e = ebgBrand[k] || { spend: 0, leads: 0 };
    metaUsed[k] = CFG.META_SOURCE === 'MASTER' ? { spend: m.spend, leads: m.leads } : { spend: e.spend, leads: e.leads };
  });
  const noMeta = [...new Set(pairs.filter(p => p.perDay > 0 && !metaUsed[norm(p.brand)]).map(p => p.brand))];

  // ---- Master Leader wise tab: B leader, E Leads Achieved (all sources, per leader)
  const mlw = master.getSheetByName(P.leaderTab).getRange('A5:Y80').getValues();
  const masterLeader = {};
  let masterLeaderTotal = 0;
  for (const r of mlw) {
    const nm = clean(r[1]);
    if (!nm) continue;
    if (norm(nm) === 'all leaders') { masterLeaderTotal = Number(r[4]) || 0; break; }
    if (norm(nm).indexOf('spend not linked') === 0) continue;
    masterLeader[norm(nm)] = { name: nm, leads: Number(r[4]) || 0 };
  }

  // ---- Leader x Brand rows (pair level), Meta split
  const brandReq = {}, brandCrm = {};
  pairs.forEach(p => {
    const k = norm(p.brand);
    brandReq[k] = (brandReq[k] || 0) + p.perDay;
    brandCrm[k] = (brandCrm[k] || 0) + p.crm;
  });
  const brandPairs = {};
  pairs.forEach(p => { const k = norm(p.brand); brandPairs[k] = (brandPairs[k] || 0) + 1; });
  const shareOf = p => {
    if (!CFG.ALLOCATE_META) return 1;
    const k = norm(p.brand);
    if (CFG.ALLOCATE_BASIS === 'CRM' && brandCrm[k]) return p.crm / brandCrm[k];
    if (brandReq[k]) return p.perDay / brandReq[k];          // normal case: share of requested leads per day
    if (brandCrm[k]) return p.crm / brandCrm[k];             // brand with no requirement this month: share of its CRM leads, so its spend is not lost
    return 1 / brandPairs[k];                                // no requirement and no CRM leads: split equally between its rows
  };
  if (tatMeta) pairs.forEach(p => { p.metaN = Math.max(p.metaN, p.crm); });   // every CRM Facebook lead is a Meta lead: a leader's Meta leads can never be fewer than the leader's CRM leads
  const brandMetaN = {};
  pairs.forEach(p => { const k = norm(p.brand); brandMetaN[k] = (brandMetaN[k] || 0) + p.metaN; });
  const metaShareOf = p => {                                 // Meta spend share of a pair when the leaders' own Meta leads are known
    const k = norm(p.brand);
    return CFG.SPEND_BASIS === 'META' && brandMetaN[k] > 0 ? p.metaN / brandMetaN[k] : shareOf(p);
  };
  const pairRows = pairs.map(p => {
    const m = metaUsed[norm(p.brand)] || { spend: 0, leads: 0 };
    const share = tatMeta ? metaShareOf(p) : shareOf(p);
    return { leader: p.leader, brand: p.brand, target: p.target,
             budget: p.monthlyBudget * budgetMult,
             metaLeads: tatMeta ? p.metaN : m.leads * share, metaSpend: m.spend * share,
             crm: p.crm, quality: p.quality, src: p.src, qsrc: p.qsrc, fsrc: p.fsrc, noLeader: false };
  });
  // Meta leads (and spend) of a brand that no Sales Leader has: one extra row per brand, so every brand total still ties to the EBG Ad Accounts sheet
  let metaNoLeader = 0;
  if (tatMeta) metaOrder.forEach(k => {
    const m = metaUsed[k] || { spend: 0, leads: 0 };
    const grp = pairRows.filter(p => norm(p.brand) === k);
    const remL = Math.max(Math.round(m.leads) - grp.reduce((t, p) => t + p.metaLeads, 0), 0);
    const remS = Math.max(m.spend - grp.reduce((t, p) => t + p.metaSpend, 0), 0);
    if (remL < 1 && remS < 0.5) return;
    const nm = (meta[k] || ebgBrand[k] || {}).name || (grp[0] && grp[0].brand) || k;
    metaNoLeader += remL;
    pairRows.push({ leader: CFG.NO_LEADER_LABEL, brand: nm, target: 0, budget: 0, metaLeads: remL, metaSpend: remS,
                    crm: 0, quality: 0, src: zeroSrc_(), qsrc: zeroSrc_(), fsrc: zeroSrc_(), noLeader: true });
  });

  // Whole-number Meta leads: round each pair's share, keeping each brand's total exact
  if (CFG.ALLOCATE_META && !tatMeta) {
    const byBrand = {};
    pairRows.forEach(p => { (byBrand[norm(p.brand)] = byBrand[norm(p.brand)] || []).push(p); });
    Object.keys(byBrand).forEach(k => {
      const grp = byBrand[k];
      const brandTotal = Math.round(grp.reduce((t, p) => t + p.metaLeads, 0));
      const fracs = grp.map(p => p.metaLeads - Math.floor(p.metaLeads));
      grp.forEach(p => { p.metaLeads = Math.floor(p.metaLeads); });
      let left = brandTotal - grp.reduce((t, p) => t + p.metaLeads, 0);
      grp.map((p, i) => ({ p, f: fracs[i] }))
         .sort((a, b) => b.f - a.f)
         .forEach(x => { if (left > 0) { x.p.metaLeads += 1; left--; } });
    });
  }
  pairRows.sort((a, b) => a.leader.localeCompare(b.leader) || a.brand.localeCompare(b.brand));

  // ---- Expand to one row per Leader x Brand x counted Lead Source
  //      Target, Budget and Meta numbers appear once per pair (first row); CRM and Quality are exact per source.
  //      Row layout: 0 leader, 1 brand, 2 target, 3 budget, 4 leader, 5 brand, 6 source,
  //                  7 META leads, 8 CRM leads, 9 quality leads, 10 qualified lead %, 11 META spent,
  //                  12 Lead Frequency (leads of this row also generated for another brand)
  const rows = [], rowInfo = [];
  pairRows.forEach(p => {
    const active = SOURCES.filter(s => p.src[s] > 0);
    (active.length ? active : ['-']).forEach((s, i) => {
      const first = i === 0;
      const crmN = s === '-' ? 0 : p.src[s];
      const qualN = s === '-' ? 0 : p.qsrc[s];
      rows.push([p.leader, p.brand,
                 first ? p.target : '', first ? p.budget : '',
                 p.leader, p.brand, s,
                 first ? p.metaLeads : '',
                 crmN,
                 qualN,
                 crmN > 0 ? qualN * 100 / crmN : '',      // Qualified Lead % = Quality x 100 / CRM
                 first ? p.metaSpend : '',
                 ctx.leadFreq.ok ? (s === '-' ? 0 : p.fsrc[s]) : '']);
      rowInfo.push({ first, target: p.target, budget: p.budget, meta: p.metaLeads, spend: p.metaSpend, crm: p.crm });
    });
  });
  const sum = i => rows.reduce((t, r) => t + (Number(r[i]) || 0), 0);
  const crmByBrand = {}, shownByLeader = {};
  rows.forEach(r => {
    const bk = norm(r[1]), lk = norm(r[0]);
    crmByBrand[bk] = (crmByBrand[bk] || 0) + (Number(r[8]) || 0);
    shownByLeader[lk] = (shownByLeader[lk] || 0) + (Number(r[8]) || 0);
  });
  const totals = { target: sum(2), budget: sum(3), meta: sum(7), crm: sum(8), quality: sum(9), spend: sum(11), freq: sum(12) };
  const totalQualPct = totals.crm > 0 ? totals.quality * 100 / totals.crm : '';

  // ---- Leader check: counted CRM leads vs the Master's Leader wise tab (column E)
  const leaderKeys = {};
  Object.keys(leaderAll).forEach(k => { leaderKeys[k] = leaderAll[k].name; });
  Object.keys(masterLeader).forEach(k => { if (!leaderKeys[k]) leaderKeys[k] = masterLeader[k].name; });
  const ldrKeys = Object.keys(leaderKeys).sort((a, b) => leaderKeys[a].localeCompare(leaderKeys[b]));
  let leaderDiffCount = 0;
  const ldr = ldrKeys.map(k => {
    const la = leaderAll[k] || { total: 0, src: zeroSrc_() };
    const ml = masterLeader[k];
    const diff = ml ? la.total - ml.leads : '';
    if (ml && Math.abs(diff) > 0.5) leaderDiffCount++;
    return [leaderKeys[k], ml ? ml.leads : '', la.total, diff,
            la.src['Facebook'], la.src['Website'], la.src['Whatsapp Cloud API'], la.src['Other'],
            shownByLeader[k] || 0,
            exLead.has(k) ? 'Left out of the table' : (!ml ? 'Not on Master ' + P.leaderTab : '')];
  });
  const ldrSum = i => ldr.reduce((t, r) => t + (Number(r[i]) || 0), 0);
  ldr.push(['TOTAL', masterLeaderTotal, allCounted, allCounted - masterLeaderTotal,
            ldrSum(4), ldrSum(5), ldrSum(6), ldrSum(7), ldrSum(8), '']);

  // ---- Totals check block (columns N:O of the period tab)
  const L = P.label;
  const info = [
    ['Report date', reportDate],
    [P.key === 'MTD' ? 'Days counted (MTD)' : 'Period', P.key === 'MTD' ? days : 'FTD = the report date'],
    ['Last refreshed', fmt(new Date(), 'dd-MMM-yyyy HH:mm')],
    ['Meta leads & spend source', CFG.META_SOURCE === 'MASTER' ? 'Master > ' + P.brandTab : 'EBG > ' + P.ebgTab + ': col G leads, col F spend'],
    ['TOTALS CHECK', ''],
    ['Lead target: this table', totals.target],
    ['Lead target: Master ' + P.brandTab + ' total', masterTotal.target],
    ['Meta leads: this table', totals.meta],
    ['Meta leads: Master ' + P.brandTab + ' total', masterTotal.leads],
    ['CRM leads, all sources: counted from CRM_Dump', allCounted],
    ['CRM leads, all sources: Master ' + P.leaderTab + ' (col E)', masterLeaderTotal],
    ['Meta spend: this table', totals.spend],
    ['Meta spend: Master ' + P.brandTab + ' total', masterTotal.spend],
    ['Meta spend: EBG ' + P.ebgTab + ', all accounts', total.spend],
    ['Budget (' + L + '): this table / monthly budget in Master', Math.round(totals.budget) + ' / ' + Math.round(monthlyBudgetTotal)],
    ['CRM leads: ' + CFG.CRM_SOURCES.join(', ') + ' (this table)', totals.crm],
    ['CRM leads left out: other lead sources', leftOutSource],
    ['CRM leads left out: ' + CFG.EXCLUDE_LEADERS.join(', ') + ' (counted sources)', leftOutLeader],
    ['Leader-brand pairs with CRM leads but no requirement', crmOnlyPairs],
    ['Brands with a requirement but no Meta row', noMeta.join(', ') || 'None'],
    ['EBG accounts not on Maps / excluded', otherNames.join('; ') || 'None'],
    ['Shared ad account split (Master Manual_Spend)', splitNotes.join('; ') || 'None'],
    ['Leaders where CRM count differs from Master ' + P.leaderTab, leaderDiffCount],
    ['Number of Quality Leads (this table, of the CRM leads above)', totals.quality],
    ['Qualified Lead % (Quality x 100 / CRM, this table)', totalQualPct],
    ['Report date = yesterday (EBG period matches)', ctx.ydayOk ? 'OK' : 'CHECK: report date is not yesterday'],
    [tatMeta ? 'Meta leads on the row "' + CFG.NO_LEADER_LABEL + '" (not assigned to a leader)' : 'Meta leads per leader', tatMeta ? metaNoLeader : 'Old split of the brand total (TAT Source Sheet not available)']
  ];

  // ---- Per-brand check: EBG (used) vs Master vs CRM
  const chk = metaOrder.map(k => {
    const m = meta[k] || { name: (ebgBrand[k] || {}).name || k, spend: 0, leads: 0, crm: 0 };
    const u = metaUsed[k];
    const crmT = crmByBrand[k] || 0;
    return [m.name, (ctx.acctNames[k] || []).join('; '),
            u.spend, m.spend, u.spend - m.spend,
            u.leads, m.leads, u.leads - m.leads,
            crmT, m.crm, u.leads - crmT,
            (CFG.META_SOURCE !== 'MASTER' && ctx.sharedBrands.has(k)) ? 'Shared ad account: split using the Master Manual_Spend entry' : ''];
  });
  chk.push(['Shared accounts (EBG)', '', shared.spend, '', '', shared.leads, '', '', '', '', '', 'Already included in the brand rows above (split)']);
  chk.push(['Not on Maps / excluded (EBG)', otherNames.join('; '), other.spend, '', '', other.leads, '', '', '', '', '', 'Left out of the Master']);

  // ---- Check statuses for the dashboard
  const usedSpendAll = metaOrder.reduce((t, k) => t + (metaUsed[k] ? metaUsed[k].spend : 0), 0);    // what EBG says each brand spent
  const usedLeadsAll = metaOrder.reduce((t, k) => t + (metaUsed[k] ? metaUsed[k].leads : 0), 0);
  const checks = [
    { label: 'Lead target ties to Master', ok: Math.abs(totals.target - masterTotal.target) <= 0.5,
      detail: inr_(totals.target) + ' vs Master ' + inr_(masterTotal.target) },
    { label: 'Meta leads (EBG) tie to Master', ok: Math.abs(totals.meta - masterTotal.leads) <= 0.5,
      detail: inr_(totals.meta) + ' vs Master ' + inr_(masterTotal.leads) },
    { label: 'Meta spend (EBG) within Rs 1,000 of Master', ok: Math.abs(totals.spend - masterTotal.spend) <= 1000,
      detail: 'Rs ' + inr_(totals.spend) + ' vs Master Rs ' + inr_(masterTotal.spend) },
    { label: 'CRM leads (all sources) tie to Master leader-wise total', ok: leaderDiffCount === 0 && Math.abs(allCounted - masterLeaderTotal) <= 0.5,
      detail: inr_(allCounted) + ' counted vs Master ' + inr_(masterLeaderTotal) + '; leaders differing: ' + leaderDiffCount },
    { label: 'Report date = yesterday (EBG period matches)', ok: ctx.ydayOk,
      detail: 'Report date ' + fmt(reportDate, 'dd-MMM-yyyy') },
    { label: 'Shared ad account split found in Manual_Spend', ok: !splitNotes.some(s => s.indexOf('no Manual_Spend') === 0),
      detail: splitNotes.join('; ') || 'None' },
    { label: 'Meta spend and leads of every brand are in the table (EBG used vs table)', ok: Math.abs(usedSpendAll - totals.spend) <= 1 && Math.abs(usedLeadsAll - totals.meta) <= 0.5,
      detail: 'Spend Rs ' + inr_(totals.spend) + ' in table vs Rs ' + inr_(usedSpendAll) + ' used; leads ' + inr_(totals.meta) + ' vs ' + inr_(usedLeadsAll) }
  ];

  return { freqOk: ctx.leadFreq.ok, P: P, rows: rows, rowInfo: rowInfo, pairRows: pairRows, totals: totals, totalQualPct: totalQualPct,
           info: info, chk: chk, ldr: ldr, checks: checks, srcTotals: srcTotals, allCounted: allCounted,
           masterTotal: masterTotal, days: days, reportDate: reportDate };
}

/* ------------------------------ period tab (Leader Performance / FTD Performance) ------------------------------ */

function writePeriod_(out, R) {
  const P = R.P, rows = R.rows, norm = norm_;
  const sh = out.getSheetByName(P.tab) || out.insertSheet(P.tab);
  sh.clear();   // clears old values, formats and borders so each refresh starts clean
  const L = P.label;

  const lead = R.swap ? ['Brand Name', 'Sales Leader Name'] : ['Sales Leader Name', 'Brand Name'];   // Brand Performance: brand first
  const header = [lead[0], lead[1], 'Lead Target (' + L + ')', 'Budget (' + L + ')',
                  lead[0], lead[1], 'Lead Source',
                  'Lead Achieved: META (' + L + ')', 'Lead Achieved: CRM (' + L + ')', 'Number of Quality Leads',
                  'Qualified Lead %', 'META Spent (' + L + ')', 'Lead Frequency'];
  const n = rows.length;
  sh.getRange(1, 1, 1, NC).setValues([header]).setFontWeight('bold').setBackground('#e8eaed');

  const shown = rows.map((r, i) => {
    const first = !CFG.LEADER_ONCE || i === 0 || norm(r[0]) !== norm(rows[i - 1][0]);
    const x = r.slice();
    if (!first) { x[0] = ''; x[4] = ''; }
    return x;
  });
  if (n) sh.getRange(2, 1, n, NC).setValues(shown);

  const T = R.totals;
  sh.getRange(n + 2, 1, 1, NC)
    .setValues([['TOTAL', '', T.target, T.budget, '', '', '', T.meta, T.crm, T.quality, R.totalQualPct, T.spend, R.freqOk ? T.freq : '']])
    .setFontWeight('bold').setBackground('#f1f3f4');
  sh.getRange(2, 3, n + 1, 2).setNumberFormat('#,##0');
  sh.getRange(2, 8, n + 1, 3).setNumberFormat('#,##0');
  sh.getRange(2, 11, n + 1, 1).setNumberFormat('0.0"%"');       // value is already x100
  sh.getRange(2, 12, n + 1, 1).setNumberFormat('#,##0.00');
  sh.getRange(2, 13, n + 1, 1).setNumberFormat('#,##0');
  sh.setFrozenRows(1);

  // Totals check block (N:O)
  sh.getRange(1, SC, R.info.length, 2).setValues(R.info);
  sh.getRange(1, SC + 1).setNumberFormat('dd-mmm-yyyy');
  sh.getRange(6, SC + 1, 9, 1).setNumberFormat('#,##0');
  sh.getRange(16, SC + 1, 4, 1).setNumberFormat('#,##0');
  sh.getRange(23, SC + 1, 2, 1).setNumberFormat('#,##0');
  sh.getRange(25, SC + 1, 1, 1).setNumberFormat('0.0"%"');
  sh.getRange(INFO_ROWS + 1, SC + 1, 1, 1).setNumberFormat('#,##0');

  // Per-brand check (N30 onward)
  const chkHead = ['Brand', 'Meta ad account(s)',
                   'Spend: used (EBG)', 'Spend: Master', 'Spend diff',
                   'Meta leads: used (EBG)', 'Meta leads: Master', 'Meta leads diff',
                   'CRM leads: Facebook (this table)', 'CRM leads: all sources (Master brand tab)', 'Meta minus CRM', 'Note'];
  sh.getRange(CHK_TITLE, SC).setValue('PER-BRAND CHECK: EBG (used) vs Master vs CRM. Small spend gaps are sync timing. Meta minus CRM = Meta leads (all sources) minus CRM Facebook leads.');
  sh.getRange(CHK_HEAD, SC, 1, 12).setValues([chkHead]);
  sh.getRange(CHK_DATA, SC, R.chk.length, 12).setValues(R.chk);
  sh.getRange(CHK_DATA, SC + 2, R.chk.length, 9).setNumberFormat('#,##0');

  // Leader check
  const ldrTitle = CHK_DATA + R.chk.length + 1, ldrHead = ldrTitle + 1, ldrData = ldrHead + 1;
  sh.getRange(ldrTitle, SC).setValue('LEADER CHECK: CRM leads counted from CRM_Dump (all sources) vs Master ' + P.leaderTab + ' column E. Only Facebook is shown in the table.');
  sh.getRange(ldrHead, SC, 1, 10).setValues([['Leader', 'Master ' + P.leaderTab + ' (col E)', 'Counted (all sources)', 'Diff',
                                              'Facebook', 'Website', 'Whatsapp Cloud API', 'Other', 'Shown in table (Facebook)', 'Note']]);
  sh.getRange(ldrData, SC, R.ldr.length, 10).setValues(R.ldr);
  sh.getRange(ldrData, SC + 1, R.ldr.length, 8).setNumberFormat('#,##0');

  sh.autoResizeColumns(1, SC + 11);
  applyStyle_(sh, R, {
    chkCount: R.chk.length, ldrTitle: ldrTitle, ldrHead: ldrHead, ldrData: ldrData, ldrCount: R.ldr.length
  });
}

/** Colourful formatting for a period tab. Called at the end of every write. */
function applyStyle_(sh, R, lay) {
  const P = R.P, rows = R.rows, rowInfo = R.rowInfo;
  const n = rows.length;
  const norm = norm_;
  const SOLID = SpreadsheetApp.BorderStyle.SOLID;
  const lastRow = sh.getLastRow();
  const RED = '#d50000';
  const isNum = x => typeof x === 'number';

  sh.setHiddenGridlines(true);
  sh.setTabColor(P.color);
  sh.getRange(1, 1, lastRow, SC + 11).setFontFamily('Roboto').setFontSize(10).setVerticalAlignment('middle');

  // Column widths and row heights
  [150, 190, 120, 120, 150, 190, 170, 150, 150, 150, 130, 150, 130, 30, 300, 260].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.setColumnWidths(SC + 2, 9, 150);   // P:X
  sh.setColumnWidth(SC + 11, 340);      // Y
  sh.setRowHeight(1, 42);
  if (n) sh.setRowHeights(2, n + 1, 26);

  // Colour-coded header blocks
  [['A1:B1', '#0d47a1'], ['C1:D1', '#1976d2'], ['E1:F1', '#00695c'], ['G1', '#455a64'],
   ['H1', '#ef6c00'], ['I1', '#2e7d32'], ['J1', '#0097a7'], ['K1', '#26a69a'], ['L1', '#6a1b9a'], ['M1', '#ad1457']].forEach(([a, c]) =>
    sh.getRange(a).setBackground(c).setFontColor('#ffffff').setFontWeight('bold')
      .setFontSize(11).setHorizontalAlignment('center').setWrap(true));

  // One soft colour band per sales leader
  const bands = ['#e3f2fd', '#fff8e1', '#e8f5e9', '#f3e5f5', '#fce4ec', '#e0f7fa'];
  const groups = [];
  rows.forEach((r, i) => {
    if (i === 0 || norm(r[0]) !== norm(rows[i - 1][0])) {
      groups.push({ start: i, end: i, color: bands[groups.length % bands.length] });
    } else {
      groups[groups.length - 1].end = i;
    }
  });
  groups.forEach(gr => sh.getRange(gr.start + 2, 1, gr.end - gr.start + 1, NC).setBackground(gr.color));

  if (n) {
    sh.getRange(2, 1, n, NC).setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
    sh.getRange(2, 1, n, 1).setFontWeight('bold').setFontSize(11).setFontColor('#0d47a1');
    sh.getRange(2, 5, n, 1).setFontWeight('bold').setFontSize(11).setFontColor('#00695c');
    sh.getRange(2, 3, n, 2).setHorizontalAlignment('right');
    sh.getRange(2, 8, n, 6).setHorizontalAlignment('right');
    sh.getRange(2, 13, n, 1).setFontColor('#ad1457').setFontWeight('bold');

    // Lead Source colours
    const srcColor = { 'Facebook': '#1565c0', 'Whatsapp Cloud API': '#2e7d32', 'Website': '#6a1b9a', 'Other': '#757575', '-': '#9e9e9e' };
    sh.getRange(2, 7, n, 1).setFontColors(rows.map(r => [srcColor[r[6]] || '#37474f']))
      .setFontWeight('bold').setHorizontalAlignment('center');

    // META achieved: green = at/above target, orange = 50-99%, red = below 50% (judged on the pair's first row)
    // CRM achieved: bold red when the pair's CRM leads are below its target (or below Meta, if CRM_RED_RULE = 'META')
    const pick = (t, v) => !t ? '#37474f' : (v >= t ? '#1b5e20' : (v >= 0.5 * t ? '#e65100' : '#b71c1c'));
    const crmLess = d => {
      const ref = CFG.CRM_RED_RULE === 'META' ? d.meta : d.target;
      return ref > 0 && d.crm < ref;
    };
    const colors = rows.map((r, i) => {
      const d = rowInfo[i];
      const crmRef = CFG.CRM_RED_RULE === 'META' ? d.meta : d.target;
      return [d.first ? pick(d.target, d.meta) : '#37474f',
              !crmRef ? '#37474f' : (crmLess(d) ? RED : '#1b5e20')];
    });
    sh.getRange(2, 8, n, 2).setFontColors(colors).setFontWeight('bold');

    // Number of Quality Leads and Qualified Lead %
    sh.getRange(2, 10, n, 1).setFontColor('#006064').setFontWeight('bold');
    sh.getRange(2, 11, n, 1).setFontColor('#00695c').setFontWeight('bold');

    // META Spent: bold red when spend is above the Budget of the pair
    const over = d => d.first && d.spend > d.budget + 0.5;
    sh.getRange(2, 12, n, 1)
      .setFontColors(rowInfo.map(d => [over(d) ? RED : '#37474f']))
      .setFontWeights(rowInfo.map(d => [over(d) ? 'bold' : 'normal']));

    // Stronger line above each new leader group
    groups.forEach(gr => sh.getRange(gr.start + 2, 1, 1, NC)
      .setBorder(true, null, null, null, null, null, '#546e7a', SpreadsheetApp.BorderStyle.SOLID_MEDIUM));
  }

  // TOTAL row (light red on the dark band so alerts stay visible)
  const tr = n + 2, T = R.totals;
  sh.getRange(tr, 1, 1, NC).setBackground('#0d47a1').setFontColor('#ffffff').setFontWeight('bold').setFontSize(11);
  sh.getRange(tr, 3, 1, 2).setHorizontalAlignment('right');
  sh.getRange(tr, 8, 1, 6).setHorizontalAlignment('right');
  const totRef = CFG.CRM_RED_RULE === 'META' ? T.meta : T.target;
  if (totRef > 0 && T.crm < totRef) sh.getRange(tr, 9).setFontColor('#ff8a80');
  if (T.spend > T.budget + 0.5) sh.getRange(tr, 12).setFontColor('#ff8a80');

  // Totals check block (N:O), rows 1-26
  sh.getRange(1, SC, 4, 2).setBackground('#eceff1');
  sh.getRange(1, SC, 4, 1).setFontWeight('bold');
  sh.getRange(1, SC + 1, INFO_ROWS, 1).setHorizontalAlignment('right');
  sh.getRange(5, SC, 1, 2).setBackground('#006064').setFontColor('#ffffff').setFontWeight('bold');
  for (let r = 6; r <= INFO_ROWS; r++) sh.getRange(r, SC, 1, 2).setBackground(r % 2 ? '#f5f5f5' : '#ffffff');
  sh.getRange(1, SC, INFO_ROWS, 2).setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
  sh.getRange(INFO_ROWS + 1, SC, 1, 2).setBackground('#ffffff').setHorizontalAlignment('right').setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
  const iv = sh.getRange(6, SC + 1, 8, 1).getValues();   // this table vs Master, in pairs
  const tol = [0.5, 0.5, 0.5, 1000];                      // the spend pair allows for EBG vs Master sync timing
  [[0, 1], [2, 3], [4, 5], [6, 7]].forEach(([a, b], idx) => {
    const ok = Math.abs(Number(iv[a][0]) - Number(iv[b][0])) <= tol[idx];
    sh.getRange(6 + a, SC, 2, 2).setBackground(ok ? '#c8e6c9' : '#ffcdd2');
  });
  const gd = Number(sh.getRange(23, SC + 1).getValue());
  sh.getRange(23, SC, 1, 2).setBackground(gd === 0 ? '#c8e6c9' : '#ffcdd2');
  sh.getRange(INFO_ROWS, SC, 1, 2).setBackground(R.info[INFO_ROWS - 1][1] === 'OK' ? '#c8e6c9' : '#ffcdd2');
  sh.getRange(KEY_ROW, SC)
    .setValue('Colour key: CRM leads in bold red = below target; Meta Spent in bold red = over Budget; Lead Achieved META: green = at/above target, orange = 50-99%, red = below 50%. Qualified Lead % = Number of Quality Leads x 100 / CRM leads. Target, Budget and Meta show once per leader-brand pair. Lead Achieved: META of a leader = the Meta-platform leads (Facebook Lead ID in the TAT Source Sheet) assigned to that leader; Meta leads no leader has are on the row "' + CFG.NO_LEADER_LABEL + '". Lead Frequency = leads of the row that were also generated for another brand (same phone number in the TAT Source Sheet).')
    .setFontStyle('italic').setFontColor('#546e7a');

  // Per-brand check block
  sh.getRange(CHK_TITLE, SC, 1, 12).setBackground('#006064').setFontColor('#ffffff').setFontWeight('bold').setFontSize(11);
  sh.getRange(CHK_HEAD, SC, 1, 12).setBackground('#00838f').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center');
  if (lay.chkCount > 0) {
    const vals = sh.getRange(CHK_DATA, SC, lay.chkCount, 12).getValues();
    vals.forEach((r, i) => {
      const row = CHK_DATA + i;
      sh.getRange(row, SC, 1, 12).setBackground(i % 2 ? '#ffffff' : '#f1f8f9')
        .setBorder(true, true, true, true, false, false, '#cfd8dc', SOLID);
      sh.getRange(row, SC + 2, 1, 9).setHorizontalAlignment('right');
      sh.getRange(row, SC + 11).setFontStyle('italic').setFontColor('#78909c');
      const paint = (col, ok) => sh.getRange(row, col)
        .setBackground(ok ? '#c8e6c9' : '#ffcdd2').setFontWeight('bold');
      if (isNum(r[4])) paint(SC + 4, Math.abs(r[4]) <= 1000);   // spend diff (EBG used - Master)
      if (isNum(r[7])) paint(SC + 7, Math.abs(r[7]) <= 0.5);    // Meta leads diff (EBG used - Master)
      if (isNum(r[10])) {                                        // Meta leads minus CRM Facebook leads
        const m = r[5];
        sh.getRange(row, SC + 10)
          .setBackground(m > 0 && Math.abs(r[10]) / m > 0.1 ? '#ffe0b2' : '#c8e6c9').setFontWeight('bold');
      }
    });
  }

  // Leader check block
  sh.getRange(lay.ldrTitle, SC, 1, 10).setBackground('#004d40').setFontColor('#ffffff').setFontWeight('bold').setFontSize(11);
  sh.getRange(lay.ldrHead, SC, 1, 10).setBackground('#00695c').setFontColor('#ffffff').setFontWeight('bold')
    .setHorizontalAlignment('center').setWrap(true);
  if (lay.ldrCount > 0) {
    const lv = sh.getRange(lay.ldrData, SC, lay.ldrCount, 10).getValues();
    lv.forEach((r, i) => {
      const row = lay.ldrData + i;
      const isTotal = String(r[0]).toUpperCase() === 'TOTAL';
      sh.getRange(row, SC, 1, 10).setBackground(isTotal ? '#b2dfdb' : (i % 2 ? '#ffffff' : '#f1f8f9'))
        .setBorder(true, true, true, true, false, false, '#cfd8dc', SOLID);
      sh.getRange(row, SC + 1, 1, 8).setHorizontalAlignment('right');
      sh.getRange(row, SC + 9).setFontStyle('italic').setFontColor('#78909c');
      sh.getRange(row, SC + 8).setFontWeight('bold');
      if (isTotal) sh.getRange(row, SC, 1, 10).setFontWeight('bold');
      if (isNum(r[3])) sh.getRange(row, SC + 3).setBackground(Math.abs(r[3]) <= 0.5 ? '#c8e6c9' : '#ffcdd2').setFontWeight('bold');
    });
  }
}

/* ------------------------------ Master Dashboard ------------------------------ */

/** Sum pair rows by leader or brand and add the derived measures. */
function aggregate_(pairRows, key) {
  const m = {};
  pairRows.forEach(p => {
    if (key === 'leader' && p.noLeader) return;              // Meta leads without a leader are in the brand and total figures only
    const k = norm_(p[key]);
    const a = m[k] || (m[k] = { name: p[key], target: 0, meta: 0, crm: 0, quality: 0, spend: 0, budget: 0 });
    a.target += p.target; a.meta += p.metaLeads; a.crm += p.crm;
    a.quality += p.quality; a.spend += p.metaSpend; a.budget += p.budget;
  });
  return Object.keys(m).map(k => derive_(m[k]));
}

function derive_(a) {
  a.ach     = a.target > 0 ? a.crm * 100 / a.target : null;        // CRM achievement %
  a.metaAch = a.target > 0 ? a.meta * 100 / a.target : null;       // Meta achievement %
  a.qpct    = a.crm > 0 ? a.quality * 100 / a.crm : null;          // Qualified lead %
  a.spPct   = a.budget > 0 ? a.spend * 100 / a.budget : null;      // spend as % of budget
  a.cpl     = a.meta > 0 ? a.spend / a.meta : null;                // cost per Meta lead
  a.cpql    = a.quality > 0 ? a.spend / a.quality : null;          // cost per quality lead
  a.sync    = a.meta > 0 ? a.crm * 100 / a.meta : null;            // CRM leads as % of Meta leads
  a.over    = a.spend > a.budget + 0.5;                            // spend above budget
  return a;
}

function statusOf_(a) {
  const parts = [];
  if (a.target > 0) parts.push(a.crm >= a.target ? 'On target' : (a.crm >= 0.5 * a.target ? 'Behind target' : 'Critical'));
  else parts.push('No target');
  if (a.over && (a.budget > 0 || a.spend > 0)) parts.push('Over budget');
  return parts.join(' | ');
}

function sevColor_(status) {
  if (status.indexOf('Critical') >= 0 || status.indexOf('Over budget') >= 0) return '#b71c1c';
  if (status.indexOf('Behind') >= 0) return '#e65100';
  if (status.indexOf('On target') >= 0) return '#1b5e20';
  return '#546e7a';
}

function sortAgg_(aggs) {
  return aggs.slice().sort((a, b) => {
    const x = a.ach == null ? -1 : a.ach, y = b.ach == null ? -1 : b.ach;
    return (y - x) || (b.crm - a.crm) || a.name.localeCompare(b.name);
  });
}

function buildDashboard_(out, ctx, mtd, ftd) {
  const NCOL = 16;                       // dashboard grid: 16 columns x 110 px
  const SOLID = SpreadsheetApp.BorderStyle.SOLID;
  const fmtD = d => ctx.fmt(d, 'dd-MMM-yyyy');
  const sh = out.getSheetByName(CFG.DASH_TAB) || out.insertSheet(CFG.DASH_TAB);
  sh.getCharts().forEach(c => sh.removeChart(c));
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart();
  sh.clear();
  sh.setRowHeights(1, sh.getMaxRows(), 21);
  sh.setHiddenGridlines(true);
  sh.setTabColor('#0d47a1');
  sh.setColumnWidths(1, NCOL, 110);
  sh.getRange(1, 1, 400, NCOL).setFontFamily('Roboto').setFontSize(10).setVerticalAlignment('middle').setBackground('#ffffff');

  const band = (row, text, bg, fg, size, height) => {
    const rg = sh.getRange(row, 1, 1, NCOL).merge();
    rg.setValue(text).setBackground(bg).setFontColor(fg).setFontWeight('bold').setFontSize(size)
      .setHorizontalAlignment('left').setVerticalAlignment('middle');
    sh.setRowHeight(row, height);
    return rg;
  };

  // ---- Title
  band(1, '  SALES LEADER & BRAND PERFORMANCE  |  MASTER DASHBOARD', '#0d47a1', '#ffffff', 22, 48);
  const sub = '  Report date: ' + fmtD(ctx.reportDate) + '   |   MTD: 1st to ' + ctx.fmt(ctx.reportDate, 'd MMM') + ' (' + ctx.days +
              ' days)   |   FTD: ' + fmtD(ctx.reportDate) + '   |   Refreshed: ' + ctx.fmt(new Date(), 'dd-MMM-yyyy HH:mm') +
              '   |   CRM = Facebook leads only   |   Meta = EBG Ad Accounts (all lead sources)';
  band(2, sub, '#1565c0', '#e3f2fd', 10, 26);
  sh.setRowHeight(3, 10);

  // ---- KPI tiles
  const kpis = (T, firstSub) => {
    const ach = T.target > 0 ? T.crm * 100 / T.target : null;
    const metaAch = T.target > 0 ? T.meta * 100 / T.target : null;
    const qp = T.crm > 0 ? T.quality * 100 / T.crm : null;
    const sp = T.budget > 0 ? T.spend * 100 / T.budget : null;
    const cpl = T.meta > 0 ? T.spend / T.meta : null;
    const cpql = T.quality > 0 ? T.spend / T.quality : null;
    const diff = T.spend - T.budget;
    return [
      { l: 'LEAD TARGET', v: T.target, f: '#,##0', s: firstSub, bg: '#1976d2', c: '#0d47a1' },
      { l: 'META LEADS (EBG)', v: T.meta, f: '#,##0', s: 'CPL: ' + (cpl == null ? '-' : 'Rs ' + inr_(cpl)) +
          '  |  Meta ach: ' + (metaAch == null ? '-' : p1_(metaAch) + '%'), bg: '#ef6c00', c: '#bf360c' },
      { l: 'CRM LEADS (FACEBOOK)', v: T.crm, f: '#,##0', s: 'CRM = ' + (T.meta > 0 ? p1_(T.crm * 100 / T.meta) + '% of Meta leads' : '-'), bg: '#2e7d32', c: '#1b5e20' },
      { l: 'CRM ACHIEVEMENT %', v: ach == null ? '' : ach, f: '0.0"%"', s: 'CRM leads / Lead Target',
        bg: '#00695c', c: ach == null ? '#37474f' : (ach >= 100 ? '#1b5e20' : (ach >= 50 ? '#e65100' : '#b71c1c')) },
      { l: 'QUALITY LEADS', v: T.quality, f: '#,##0', s: 'CPQL: ' + (cpql == null ? '-' : 'Rs ' + inr_(cpql)), bg: '#0097a7', c: '#006064' },
      { l: 'QUALIFIED LEAD %', v: qp == null ? '' : qp, f: '0.0"%"', s: 'Quality x 100 / CRM leads', bg: '#26a69a', c: '#00695c' },
      { l: 'META SPENT (Rs)', v: T.spend, f: '#,##0', s: 'Budget: Rs ' + inr_(T.budget), bg: '#6a1b9a', c: '#4a148c' },
      { l: 'SPEND % OF BUDGET', v: sp == null ? '' : sp, f: '0.0"%"', s: diff > 0 ? 'Over budget by Rs ' + inr_(diff) : 'Under budget by Rs ' + inr_(-diff),
        bg: '#8e24aa', c: sp == null ? '#37474f' : (sp > 100 ? '#b71c1c' : '#1b5e20') }
    ];
  };
  const tiles = (row, T, firstSub) => {
    kpis(T, firstSub).forEach((k, i) => {
      const c = 1 + i * 2;
      sh.getRange(row, c, 1, 2).merge().setValue(k.l).setBackground(k.bg).setFontColor('#ffffff')
        .setFontWeight('bold').setFontSize(9).setHorizontalAlignment('center');
      sh.getRange(row + 1, c, 1, 2).merge().setValue(k.v === '' ? '-' : k.v).setNumberFormat(k.f).setBackground('#fafafa')
        .setFontSize(22).setFontWeight('bold').setFontColor(k.c).setHorizontalAlignment('center');
      sh.getRange(row + 2, c, 1, 2).merge().setValue(k.s).setBackground('#fafafa')
        .setFontSize(9).setFontColor('#546e7a').setHorizontalAlignment('center');
      sh.getRange(row, c, 3, 2).setBorder(true, true, true, true, false, false, '#cfd8dc', SOLID);
    });
    sh.setRowHeight(row, 24); sh.setRowHeight(row + 1, 46); sh.setRowHeight(row + 2, 24);
  };
  band(4, '  MONTH TO DATE (MTD)  -  1st to ' + ctx.fmt(ctx.reportDate, 'd MMM'), '#e3f2fd', '#0d47a1', 12, 28);
  tiles(5, mtd.totals, 'Days counted: ' + ctx.days);
  sh.setRowHeight(8, 10);
  band(9, '  FOR THE DAY (FTD)  -  ' + fmtD(ctx.reportDate), '#fff3e0', '#e65100', 12, 28);
  tiles(10, ftd.totals, 'Report day');
  sh.setRowHeight(13, 10);

  // ---- Aggregates and tables data
  const mL = sortAgg_(aggregate_(mtd.pairRows, 'leader')), mB = sortAgg_(aggregate_(mtd.pairRows, 'brand'));
  const fL = sortAgg_(aggregate_(ftd.pairRows, 'leader')), fB = sortAgg_(aggregate_(ftd.pairRows, 'brand'));
  const totalAgg = T => derive_({ name: 'TOTAL', target: T.target, meta: T.meta, crm: T.crm, quality: T.quality, spend: T.spend, budget: T.budget });

  // ---- Key insights
  const insights = buildInsights_(mtd, ftd, mL, mB, fL, fB, ctx);
  band(14, '  KEY INSIGHTS AT A GLANCE', '#fff8e1', '#e65100', 12, 28);
  const INSIGHT_ROWS = 11;
  insights.slice(0, INSIGHT_ROWS).forEach((it, i) => {
    const rg = sh.getRange(15 + i, 1, 1, NCOL).merge();
    rg.setValue('  ' + it.t).setFontColor(it.c).setFontSize(10).setWrap(true).setHorizontalAlignment('left')
      .setBackground(i % 2 ? '#ffffff' : '#fafafa');
    sh.setRowHeight(15 + i, 30);
  });
  sh.setRowHeight(15 + INSIGHT_ROWS, 10);

  // ---- Charts section header (charts are placed after the tables are written)
  const CH_TOP = 27;
  band(CH_TOP, '  CHARTS', '#e8eaf6', '#283593', 12, 28);
  const CH1 = CH_TOP + 1, CH2 = CH1 + 19, CH3 = CH2 + 19;        // 19 rows x 21 px = 399 px per chart row
  const TABLES_TOP = CH3 + 19 + 1;

  // ---- Tables
  const hdrCells = ['', '', 'Lead Target', 'Meta Leads', 'CRM Leads', 'CRM Ach %', 'Quality Leads', 'Qualified %',
                    'Meta Spent (Rs)', 'Budget (Rs)', 'Spend % of Budget', 'CPL (Rs)', 'CPQL (Rs)', 'CRM / Meta %', 'Status', 'Rank'];
  const table = (startRow, title, bg, entity, aggs, tot) => {
    band(startRow, '  ' + title, bg, '#ffffff', 12, 30);
    const hdrRow = startRow + 1;
    const hdr = hdrCells.slice(); hdr[0] = entity;
    sh.getRange(hdrRow, 1, 1, NCOL).setValues([hdr]).setBackground('#37474f').setFontColor('#ffffff')
      .setFontWeight('bold').setHorizontalAlignment('center').setWrap(true);
    sh.getRange(hdrRow, 1).setHorizontalAlignment('left');
    sh.setRowHeight(hdrRow, 38);
    const toRow = (a, rank) => {
      const st = statusOf_(a);
      return [a.name, '', a.target, a.meta, a.crm, a.ach == null ? '' : a.ach, a.quality, a.qpct == null ? '' : a.qpct,
              a.spend, a.budget, a.spPct == null ? '' : a.spPct, a.cpl == null ? '' : a.cpl, a.cpql == null ? '' : a.cpql,
              a.sync == null ? '' : a.sync, st, rank];
    };
    const n = aggs.length;
    const first = hdrRow + 1;
    if (n) {
      const data = aggs.map((a, i) => toRow(a, a.ach == null ? '' : i + 1));
      sh.getRange(first, 1, n, NCOL).setValues(data);
      sh.getRange(first, 1, n, NCOL).setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
      sh.getRange(first, 1, n, 1).setFontWeight('bold').setFontColor('#0d47a1');
      sh.getRange(first, 3, n, 1).setFontColor('#37474f');
      sh.getRange(first, 6, n, 1).setFontColors(aggs.map(a => [a.ach == null ? '#37474f' : (a.ach >= 100 ? '#1b5e20' : (a.ach >= 50 ? '#e65100' : '#b71c1c'))])).setFontWeight('bold');
      sh.getRange(first, 8, n, 1).setFontColor('#00695c').setFontWeight('bold');
      sh.getRange(first, 11, n, 1).setFontColors(aggs.map(a => [a.spPct != null && a.spPct > 100 ? '#b71c1c' : '#1b5e20'])).setFontWeight('bold');
      sh.getRange(first, 15, n, 1).setFontColors(aggs.map(a => [sevColor_(statusOf_(a))])).setFontWeight('bold');
      for (let i = 0; i < n; i++) if (i % 2) sh.getRange(first + i, 1, 1, NCOL).setBackground('#f5f9ff');
    }
    const totalRow = first + n;
    const tr = toRow(tot, '');
    sh.getRange(totalRow, 1, 1, NCOL).setValues([tr]).setBackground('#cfd8dc').setFontWeight('bold').setFontColor('#263238');
    sh.getRange(totalRow, 1, 1, NCOL).setBorder(true, true, true, true, true, true, '#90a4ae', SOLID);
    const r0 = first, cnt = n + 1;
    sh.getRange(r0, 3, cnt, 3).setNumberFormat('#,##0').setHorizontalAlignment('right');
    sh.getRange(r0, 6, cnt, 1).setNumberFormat('0.0"%"').setHorizontalAlignment('right');
    sh.getRange(r0, 7, cnt, 1).setNumberFormat('#,##0').setHorizontalAlignment('right');
    sh.getRange(r0, 8, cnt, 1).setNumberFormat('0.0"%"').setHorizontalAlignment('right');
    sh.getRange(r0, 9, cnt, 2).setNumberFormat('#,##0').setHorizontalAlignment('right');
    sh.getRange(r0, 11, cnt, 1).setNumberFormat('0.0"%"').setHorizontalAlignment('right');
    sh.getRange(r0, 12, cnt, 2).setNumberFormat('#,##0').setHorizontalAlignment('right');
    sh.getRange(r0, 14, cnt, 1).setNumberFormat('0.0"%"').setHorizontalAlignment('right');
    sh.getRange(r0, 15, cnt, 2).setHorizontalAlignment('center');
    sh.setRowHeights(first, n + 1, 24);
    return { hdrRow: hdrRow, first: first, n: n, totalRow: totalRow, next: totalRow + 2 };
  };
  const t1 = table(TABLES_TOP, 'MTD  |  LEADER-WISE PERFORMANCE', '#0d47a1', 'Sales Leader', mL, totalAgg(mtd.totals));
  const t2 = table(t1.next, 'MTD  |  BRAND-WISE PERFORMANCE', '#00695c', 'Brand', mB, totalAgg(mtd.totals));
  const t3 = table(t2.next, 'FTD (' + fmtD(ctx.reportDate) + ')  |  LEADER-WISE PERFORMANCE', '#e65100', 'Sales Leader', fL, totalAgg(ftd.totals));
  const t4 = table(t3.next, 'FTD (' + fmtD(ctx.reportDate) + ')  |  BRAND-WISE PERFORMANCE', '#6a1b9a', 'Brand', fB, totalAgg(ftd.totals));

  // ---- Data quality and lead source mix
  let r = t4.next;
  band(r, '  DATA QUALITY & SYNC CHECKS', '#37474f', '#ffffff', 12, 30);
  const chkHdr = r + 1;
  sh.getRange(chkHdr, 1, 1, NCOL).setValues([['Check', '', '', '', '', 'MTD', 'FTD', 'Detail (MTD)', '', '', '', '', '', '', '', '']])
    .setBackground('#546e7a').setFontColor('#ffffff').setFontWeight('bold');
  sh.getRange(chkHdr, 6, 1, 2).setHorizontalAlignment('center');
  let failed = 0;
  mtd.checks.forEach((c, i) => {
    const f = ftd.checks[i];
    const row = chkHdr + 1 + i;
    sh.getRange(row, 1, 1, NCOL).setValues([[c.label, '', '', '', '', c.ok ? 'OK' : 'CHECK', f.ok ? 'OK' : 'CHECK', c.detail, '', '', '', '', '', '', '', '']])
      .setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
    sh.getRange(row, 6, 1, 2).setHorizontalAlignment('center').setFontWeight('bold');
    sh.getRange(row, 6).setBackground(c.ok ? '#c8e6c9' : '#ffcdd2').setFontColor(c.ok ? '#1b5e20' : '#b71c1c');
    sh.getRange(row, 7).setBackground(f.ok ? '#c8e6c9' : '#ffcdd2').setFontColor(f.ok ? '#1b5e20' : '#b71c1c');
    sh.getRange(row, 8).setFontColor('#546e7a');
    if (!c.ok) failed++;
    if (!f.ok) failed++;
  });
  r = chkHdr + mtd.checks.length + 2;
  band(r, '  LEAD SOURCE MIX  -  all CRM leads (MTD), before the Facebook-only filter', '#455a64', '#ffffff', 12, 30);
  const mixHdr = r + 1;
  sh.getRange(mixHdr, 1, 1, NCOL).setValues([['Lead Source', '', 'CRM Leads', 'Share %', '', '', '', '', '', '', '', '', '', '', '', '']])
    .setBackground('#546e7a').setFontColor('#ffffff').setFontWeight('bold');
  const mixTotal = mtd.allCounted || 1;
  SOURCES.forEach((s, i) => {
    const row = mixHdr + 1 + i;
    sh.getRange(row, 1, 1, 4).setValues([[s, '', mtd.srcTotals[s], mtd.srcTotals[s] * 100 / mixTotal]])
      .setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
    sh.getRange(row, 3).setNumberFormat('#,##0');
    sh.getRange(row, 4).setNumberFormat('0.0"%"');
  });
  sh.getRange(mixHdr + 1, 1, 4, 1).setFontWeight('bold');
  const mixEnd = mixHdr + 4;
  sh.getRange(mixEnd + 2, 1).setValue('Notes: CRM = Facebook leads only (CRM_Dump column F). Quality leads = Status in ' +
    CFG.QUALITY_STATUSES.join(', ') + '. Meta leads and spend = EBG Ad Accounts. Targets, budgets and leads follow the Master PM Report v5. ' +
    'Per-leader Meta numbers are an allocation of each brand total (Meta does not record the sales leader).')
    .setFontStyle('italic').setFontColor('#78909c');

  // ---- Charts
  const addChart = (type, title, ranges, row, col, colors, extra) => {
    let b = sh.newChart().setChartType(type);
    ranges.forEach(rg => { b = b.addRange(rg); });
    b = b.setNumHeaders(1).setPosition(row, col, 0, 0)
         .setOption('title', title).setOption('width', 876).setOption('height', 380)
         .setOption('legend', { position: 'top' }).setOption('colors', colors)
         .setOption('titleTextStyle', { fontSize: 14, bold: true });
    if (extra) Object.keys(extra).forEach(k => { b = b.setOption(k, extra[k]); });
    sh.insertChart(b.build());
  };
  const col = (t, c) => sh.getRange(t.hdrRow, c, t.n + 1, 1);
  if (t1.n > 0) {
    addChart(Charts.ChartType.BAR, 'MTD: CRM Leads vs Lead Target by Sales Leader',
      [col(t1, 1), col(t1, 3), col(t1, 5)], CH1, 1, ['#90caf9', '#2e7d32'], { reverseCategories: true });
    addChart(Charts.ChartType.BAR, 'MTD: CRM Achievement % vs Qualified Lead % by Sales Leader',
      [col(t1, 1), col(t1, 6), col(t1, 8)], CH1, 9, ['#2e7d32', '#0097a7'], { reverseCategories: true });
  }
  if (t2.n > 0) {
    addChart(Charts.ChartType.COLUMN, 'MTD: Meta Spent vs Budget by Brand (Rs)',
      [col(t2, 1), col(t2, 10), col(t2, 9)], CH2, 1, ['#b39ddb', '#6a1b9a']);
    addChart(Charts.ChartType.COLUMN, 'MTD: Meta Leads vs CRM Leads by Brand',
      [col(t2, 1), col(t2, 4), col(t2, 5)], CH2, 9, ['#ef6c00', '#2e7d32']);
  }
  if (t3.n > 0) {
    addChart(Charts.ChartType.BAR, 'FTD: CRM Leads vs Lead Target by Sales Leader',
      [col(t3, 1), col(t3, 3), col(t3, 5)], CH3, 1, ['#ffcc80', '#2e7d32'], { reverseCategories: true });
  }
  addChart(Charts.ChartType.PIE, 'Lead Source Mix (all CRM leads, MTD)',
    [sh.getRange(mixHdr, 1, 5, 1), sh.getRange(mixHdr, 3, 5, 1)], CH3, 9,
    ['#1565c0', '#6a1b9a', '#2e7d32', '#757575'], { pieHole: 0.4, legend: { position: 'right' } });

  return { failedChecks: failed };
}

/* ------------------------------ Lead Frequency: analysis view (shared by the dashboard tab and the e-mail) ------------------------------ */

/**
 * Turns the raw Lead Frequency analysis into brand rows, leader rows, frequency bands, brand pairs, a brand matrix, a daily trend and plain-language insights.
 * Pure function (no Apps Script services). Lead Frequency of a lead = number of different brands its phone number came for.
 * Repeat lead = a lead with Lead Frequency 2 or more. Quality % = Quality leads x 100 / leads (Quality = Status in CFG.QUALITY_STATUSES).
 */
function lfView_(an) {
  const G = '#1b5e20', O = '#e65100', R = '#b71c1c', B = '#0d47a1';
  const pct = (a, b) => b > 0 ? a * 100 / b : null;
  const qpc = (a, b) => an.qOk ? pct(a, b) : null;
  const seg = x => {
    const s = Object.assign({}, x, { n1: x.uniq - x.multi, pct: pct(x.multi, x.uniq), avg: x.uniq > 0 ? x.sumN / x.uniq : null,
      qp: qpc(x.q, x.uniq), q1p: qpc(x.q - x.qm, x.uniq - x.multi), qmp: qpc(x.qm, x.multi) });
    s.dq = s.q1p != null && s.qmp != null ? s.qmp - s.q1p : null;                 // Quality of repeat leads minus Quality of single-brand leads (pts)
    return s;
  };
  const byRepeat = (a, b) => b.multi - a.multi || (b.pct || 0) - (a.pct || 0) || String(a.name).localeCompare(String(b.name));
  const brands = Object.keys(an.brands).map(k => an.brands[k]).filter(a => a.uniq > 0).map(a => {
    const s = seg(a);
    s.top = Object.keys(a.pairs).map(o => a.pairs[o]).sort((x, y) => y.n - x.n || x.name.localeCompare(y.name));
    return s;
  }).sort(byRepeat);
  const leaders = Object.keys(an.leaders).map(k => seg(an.leaders[k])).filter(a => a.uniq > 0).sort(byRepeat);
  const lb = Object.keys(an.lb).map(k => seg(an.lb[k])).filter(a => a.uniq > 0).sort((a, b) => b.multi - a.multi || b.uniq - a.uniq || a.leader.localeCompare(b.leader));
  const all = { uniq: an.uniq, multi: an.multi, pct: pct(an.multi, an.uniq), units: an.units, avg: an.uniq > 0 ? an.units / an.uniq : null,
    qp: qpc(an.uq, an.units), q1p: qpc(an.uq - an.rq, an.units - an.ru), qmp: qpc(an.rq, an.ru), ru: an.ru };
  all.dq = all.q1p != null && all.qmp != null ? all.qmp - all.q1p : null;
  const bands = [1, 2, 3, 4].map(n => {
    const b = an.bands[n] || { n: 0, q: 0 };
    return { n: b.n, q: b.q, label: n === 1 ? '1 brand (single)' : (n === 4 ? '4+ brands' : n + ' brands'), share: pct(b.n, an.units), qp: qpc(b.q, b.n) };
  });
  const pb = {};
  brands.forEach(a => Object.keys(a.pairs).forEach(o => {
    const k = [norm_(a.name), o].sort().join('|'), n = a.pairs[o].n;
    if (!pb[k] || n > pb[k].n) pb[k] = { a: a.name, b: a.pairs[o].name, n: n, share: pct(n, a.uniq), aUniq: a.uniq };
  }));
  const pairs = Object.keys(pb).map(k => pb[k]).sort((x, y) => y.n - x.n || x.a.localeCompare(y.a));
  const mBrands = brands.filter(a => a.multi > 0).slice(0, 15);
  const matrix = mBrands.map(a => mBrands.map(b => norm_(a.name) === norm_(b.name) ? null : ((a.pairs[norm_(b.name)] || {}).n || 0)));
  const days = Object.keys(an.days).map(Number).sort((a, b) => a - b).map(k => seg(an.days[k]));

  // ---- insights, most important first. Colour: red problem, orange watch, green good, blue info.
  const f1 = p1_, sg = d => (d >= 0 ? '+' : '') + f1(d);
  const ins = [];
  if (all.uniq > 0) ins.push({ c: B, t: 'Overall (MTD): ' + inr_(all.uniq) + ' unique phone numbers; ' + inr_(all.multi) + ' (' + f1(all.pct) + '%) came for 2 or more brands. Counted brand by brand that is ' + inr_(all.units) +
    ' lead-brand entries, so one unique lead sits under ' + all.avg.toFixed(2) + ' brands on average.' });
  if (an.qOk && all.dq != null) ins.push({ c: all.dq < -1 ? R : (all.dq > 1 ? G : B), t: 'Lead quality: leads that came for 2+ brands are Quality ' + f1(all.qmp) + '% against ' + f1(all.q1p) + '% for single-brand leads (' + sg(all.dq) + ' pts). ' +
    (all.dq < -1 ? 'Repeat leads are weaker: they are shopping around and convert less.' : (all.dq > 1 ? 'Repeat leads are stronger: interest in more than one brand is a buying signal.' : 'Repeat leads are about as good as single-brand leads.')) });
  const bq = bands.filter(b => b.n >= 10 && b.qp != null);
  if (an.qOk && bq.length >= 2) {
    const lo = bq[0], hi = bq[bq.length - 1];
    ins.push({ c: hi.qp < lo.qp - 1 ? R : (hi.qp > lo.qp + 1 ? G : B), t: 'Quality % by Lead Frequency: ' + bq.map(b => b.label + ' ' + f1(b.qp) + '%').join(' | ') + '. ' +
      (hi.qp < lo.qp - 1 ? 'The more brands a lead asks for, the lower the Quality: do not count such leads at full value.' : (hi.qp > lo.qp + 1 ? 'The more brands a lead asks for, the higher the Quality.' : 'Quality does not move much with Lead Frequency.')) });
  }
  const bBig = brands.filter(a => a.uniq >= 30);
  if (bBig.length) {
    const top = bBig.slice().sort((a, b) => b.pct - a.pct).slice(0, 3);
    ins.push({ c: O, t: 'Highest repeat share (brands with 30+ unique leads): ' + top.map(a => a.name + ' ' + f1(a.pct) + '% (' + inr_(a.multi) + ' of ' + inr_(a.uniq) + ')').join(', ') +
      '. These brands share their audience most with other brands (overall ' + f1(all.pct || 0) + '%).' });
    const low = bBig.slice().sort((a, b) => a.pct - b.pct).slice(0, 2);
    if (low.length) ins.push({ c: G, t: 'Most exclusive audience (lowest repeat share): ' + low.map(a => a.name + ' ' + f1(a.pct) + '%').join(', ') + '.' });
  }
  const bq2 = brands.filter(a => a.multi >= 10 && a.dq != null);
  if (an.qOk && bq2.length) {
    const worst = bq2.slice().sort((a, b) => a.dq - b.dq)[0], best = bq2.slice().sort((a, b) => b.dq - a.dq)[0];
    ins.push({ c: worst.dq < -1 ? R : B, t: 'Repeat vs single-brand quality by brand (10+ repeat leads): weakest repeat leads ' + worst.name + ' (Quality ' + f1(worst.qmp) + '% vs ' + f1(worst.q1p) + '%, ' + sg(worst.dq) + ' pts); ' +
      (best.name !== worst.name ? 'strongest ' + best.name + ' (' + f1(best.qmp) + '% vs ' + f1(best.q1p) + '%, ' + sg(best.dq) + ' pts).' : '') });
  }
  if (pairs.length) ins.push({ c: B, t: 'Most shared audiences (leads that came for both brands): ' + pairs.slice(0, 4).map(p => p.a + ' + ' + p.b + ' (' + inr_(p.n) + ', ' + f1(p.share) + '% of ' + p.a + ' leads)').join(', ') +
    '. The same people are being paid for twice: review overlapping audiences and exclusions between these brands.' });
  const lBig = leaders.filter(a => a.uniq >= 30);
  if (lBig.length > 1) {
    const hi = lBig.slice().sort((a, b) => b.pct - a.pct).slice(0, 3);
    ins.push({ c: O, t: 'Sales Leaders handling the most repeat leads (30+ unique leads): ' + hi.map(a => a.name + ' ' + f1(a.pct) + '% (' + inr_(a.multi) + ')').join(', ') + '. A repeat lead already talked to for another brand needs a joined-up pitch, not a fresh one.' });
  }
  const lq = leaders.filter(a => a.multi >= 10 && a.dq != null);
  if (an.qOk && lq.length > 1) {
    const w = lq.slice().sort((a, b) => a.qmp - b.qmp)[0], b2 = lq.slice().sort((a, b) => b.qmp - a.qmp)[0];
    ins.push({ c: B, t: 'Quality of repeat leads by Sales Leader (10+ repeat leads): lowest ' + w.name + ' ' + f1(w.qmp) + '% (single-brand ' + f1(w.q1p) + '%), highest ' + b2.name + ' ' + f1(b2.qmp) + '% (single-brand ' + f1(b2.q1p) + '%).' });
  }
  if (lb.length && lb[0].multi > 0) ins.push({ c: B, t: 'Biggest Sales Leader x Brand repeat pools: ' + lb.filter(x => x.multi > 0).slice(0, 3).map(x => x.leader + ' | ' + x.brand + ' ' + inr_(x.multi) + ' repeat of ' + inr_(x.uniq) + ' (' + f1(x.pct) + '%)').join(', ') + '.' });
  if (days.length >= 6) {
    const a1 = days.slice(-3), a0 = days.slice(0, -3);
    const sm = (arr, f) => arr.reduce((t, d) => t + d[f], 0);
    const r1 = pct(sm(a1, 'multi'), sm(a1, 'uniq')), r0 = pct(sm(a0, 'multi'), sm(a0, 'uniq'));
    if (r1 != null && r0 != null) ins.push({ c: r1 > r0 + 1 ? O : (r1 < r0 - 1 ? G : B), t: 'Trend: repeat share of the last 3 days is ' + f1(r1) + '% against ' + f1(r0) + '% earlier in the month (' + (r1 > r0 + 1 ? 'rising' : (r1 < r0 - 1 ? 'falling' : 'steady')) + ').' });
  }
  if (an.ftdUniq > 0) ins.push({ c: B, t: 'FTD (report day): ' + inr_(an.ftdUniq) + ' unique phone numbers, ' + inr_(an.ftdMulti) + ' (' + f1(an.ftdMulti * 100 / an.ftdUniq) + '%) came for 2 or more brands.' });
  ins.push({ c: '#546e7a', t: 'Data note: a lead is a phone number (last 10 digits of the TAT Source Sheet lead id); its brands = every brand that number appears under in the sheet; all lead sources are included. Rows without a phone number are not counted. ' +
    (an.qOk ? 'Quality = lead Status in the Quality list; a lead-brand entry is Quality if any of its rows is Quality.' : 'The TAT Source Sheet has no Status column, so Quality % is not shown.') });
  return { brands: brands, leaders: leaders, lb: lb, all: all, bands: bands, pairs: pairs, mBrands: mBrands, matrix: matrix, days: days, insights: ins };
}

/* ------------------------------ Lead Frequency Dashboard tab ------------------------------ */

/** Refreshes only the Lead Frequency Dashboard tab (the other tabs are not touched). */
function refreshLeadFrequency() {
  const ctx = loadContext_(true);
  if (!ctx.leadFreq.ok) throw new Error('Lead Frequency could not be built: ' + (ctx.leadFreq.note || 'no lead id found'));
  const out = SpreadsheetApp.openById(CFG.OUT_SHEET_ID);
  lfWriteDashboard_(out, ctx, ctx.leadFreq);
  orderTabs_(out);
  out.setActiveSheet(out.getSheetByName(CFG.LF_TAB));
  out.toast('Refreshed: ' + CFG.LF_TAB + '.', 'Performance', 6);
}

/**
 * Lead Frequency Dashboard: brand-wise and sales leader-wise Lead Frequency mapped with Lead Quality %.
 * Lead Frequency of a lead = number of different brands the same phone number came for (TAT Source Sheet). Repeat lead = 2 or more brands.
 * Sections: tiles, key insights, 8 charts, brand table, sales leader table, Lead Frequency bands, daily trend, top brand pairs, brand x brand matrix, leader x brand pools.
 */
function lfWriteDashboard_(out, ctx, fl) {
  const NCOL = 16, SOLID = SpreadsheetApp.BorderStyle.SOLID;
  const an = fl.analysis, V = lfView_(an), A = V.all;
  const sh = out.getSheetByName(CFG.LF_TAB) || out.insertSheet(CFG.LF_TAB);
  sh.getCharts().forEach(c => sh.removeChart(c));
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart();
  sh.clear();
  if (sh.getMaxColumns() < NCOL) sh.insertColumnsAfter(sh.getMaxColumns(), NCOL - sh.getMaxColumns());
  if (sh.getMaxRows() < 450) sh.insertRowsAfter(sh.getMaxRows(), 450 - sh.getMaxRows());
  sh.setRowHeights(1, sh.getMaxRows(), 21);
  sh.setHiddenGridlines(true);
  sh.setTabColor('#ad1457');
  sh.setColumnWidths(1, NCOL, 110);
  sh.setColumnWidth(1, 200);
  sh.setColumnWidth(NCOL, 330);
  sh.getRange(1, 1, 450, NCOL).setFontFamily('Roboto').setFontSize(10).setVerticalAlignment('middle').setBackground('#ffffff');
  const band = (row, text, bg, fg, size, height) => {
    sh.getRange(row, 1, 1, NCOL).merge().setValue(text).setBackground(bg).setFontColor(fg).setFontWeight('bold').setFontSize(size)
      .setHorizontalAlignment('left').setVerticalAlignment('middle');
    sh.setRowHeight(row, height);
  };
  const v = x => x == null ? '' : x;
  const r2 = x => x == null ? '' : Math.round(x * 100) / 100;
  const G = '#1b5e20', R = '#b71c1c', GREY = '#37474f';
  const dqCol = d => d == null ? GREY : (d < -1 ? R : (d > 1 ? G : GREY));
  const range = '1 to ' + ctx.fmt(ctx.reportDate, 'd MMM');

  band(1, '  LEAD FREQUENCY DASHBOARD  |  THE SAME PHONE NUMBER COMING FOR DIFFERENT BRANDS, MAPPED WITH LEAD QUALITY', '#ad1457', '#ffffff', 20, 48);
  band(2, '  MTD: ' + range + ' (' + ctx.days + ' days)   |   Report date: ' + ctx.fmt(ctx.reportDate, 'dd-MMM-yyyy') + '   |   Refreshed: ' + ctx.fmt(new Date(), 'dd-MMM-yyyy HH:mm') +
          '   |   Source: Daily Brand-Wise TAT Source Sheet (phone number = last 10 digits of the lead id)   |   Quality = Status in the Quality list', '#c2185b', '#fce4ec', 10, 26);
  sh.setRowHeight(3, 10);

  // ---- tiles
  band(4, '  THE BIG PICTURE  -  Lead Frequency = number of different brands one phone number came for; repeat lead = 2 or more brands', '#fce4ec', '#880e4f', 12, 28);
  const ftdPct = an.ftdUniq > 0 ? an.ftdMulti * 100 / an.ftdUniq : null;
  const tiles = [
    { l: 'UNIQUE LEADS (PHONE NO.)', v: A.uniq, f: '#,##0', s: 'MTD, each phone number counted once', bg: '#1976d2', c: '#0d47a1' },
    { l: 'REPEAT LEADS (2+ BRANDS)', v: A.multi, f: '#,##0', s: 'Came for 2 or more brands', bg: '#ad1457', c: '#880e4f' },
    { l: 'REPEAT %', v: A.pct, f: '0.0"%"', s: 'Repeat leads / unique leads', bg: '#c2185b', c: '#880e4f' },
    { l: 'AVG BRANDS PER LEAD', v: A.avg, f: '0.00', s: 'Lead-brand entries: ' + inr_(A.units), bg: '#6a1b9a', c: '#4a148c' },
    { l: 'QUALITY % (ALL LEADS)', v: A.qp, f: '0.0"%"', s: 'Quality leads x 100 / lead-brand entries', bg: '#0097a7', c: '#006064' },
    { l: 'QUALITY %: SINGLE BRAND', v: A.q1p, f: '0.0"%"', s: 'Leads that came for one brand only', bg: '#26a69a', c: '#00695c' },
    { l: 'QUALITY %: REPEAT LEADS', v: A.qmp, f: '0.0"%"', s: A.dq == null ? '-' : (A.dq >= 0 ? '+' : '') + p1_(A.dq) + ' pts vs single-brand', bg: '#00695c', c: dqCol(A.dq) },
    { l: 'FTD REPEAT LEADS', v: an.ftdMulti, f: '#,##0', s: 'of ' + inr_(an.ftdUniq) + ' unique today' + (ftdPct == null ? '' : ' (' + p1_(ftdPct) + '%)'), bg: '#e65100', c: '#bf360c' }
  ];
  tiles.forEach((k, i) => {
    const c = 1 + i * 2;
    sh.getRange(5, c, 1, 2).merge().setValue(k.l).setBackground(k.bg).setFontColor('#ffffff').setFontWeight('bold').setFontSize(9).setHorizontalAlignment('center');
    sh.getRange(6, c, 1, 2).merge().setValue(k.v == null ? '-' : k.v).setNumberFormat(k.f).setBackground('#fafafa').setFontSize(22).setFontWeight('bold').setFontColor(k.c).setHorizontalAlignment('center');
    sh.getRange(7, c, 1, 2).merge().setValue(k.s).setBackground('#fafafa').setFontSize(9).setFontColor('#546e7a').setHorizontalAlignment('center');
    sh.getRange(5, c, 3, 2).setBorder(true, true, true, true, false, false, '#cfd8dc', SOLID);
  });
  sh.setRowHeight(5, 24); sh.setRowHeight(6, 46); sh.setRowHeight(7, 24); sh.setRowHeight(8, 10);

  // ---- insights
  band(9, '  KEY INSIGHTS AT A GLANCE', '#fff8e1', '#e65100', 12, 28);
  const ins = V.insights.slice(0, 12);
  ins.forEach((it, i) => {
    sh.getRange(10 + i, 1, 1, NCOL).merge().setValue('  ' + it.t).setFontColor(it.c).setWrap(true).setHorizontalAlignment('left').setBackground(i % 2 ? '#ffffff' : '#fafafa');
    sh.setRowHeight(10 + i, 32);
  });
  const CH_TOP = 10 + ins.length + 1;
  sh.setRowHeight(CH_TOP - 1, 10);
  band(CH_TOP, '  CHARTS', '#e8eaf6', '#283593', 12, 28);
  const CH1 = CH_TOP + 1, CH2 = CH1 + 19, CH3 = CH2 + 19, CH4 = CH3 + 19;
  const TABLES_TOP = CH4 + 19 + 1;

  // ---- tables (the charts read these)
  const tbl = (startRow, title, bg, hdrCells, rows, fmts, leftCols) => {
    band(startRow, '  ' + title, bg, '#ffffff', 12, 30);
    const h = startRow + 1, n = rows.length;
    sh.getRange(h, 1, 1, hdrCells.length).setValues([hdrCells]).setBackground('#37474f').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center').setWrap(true);
    sh.getRange(h, 1).setHorizontalAlignment('left');
    sh.setRowHeight(h, 44);
    if (n) {
      sh.getRange(h + 1, 1, n, hdrCells.length).setValues(rows).setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
      (fmts || []).forEach((f, j) => { if (f) sh.getRange(h + 1, j + 1, n, 1).setNumberFormat(f); });
      sh.getRange(h + 1, 1, n, 1).setFontWeight('bold').setFontColor('#880e4f').setHorizontalAlignment('left').setWrap(true);
      sh.getRange(h + 1, 2, n, hdrCells.length - 1).setHorizontalAlignment('center');
      (leftCols || []).forEach(c => sh.getRange(h + 1, c, n, 1).setHorizontalAlignment('left'));
      for (let i = 0; i < n; i++) if (i % 2) sh.getRange(h + 1 + i, 1, 1, hdrCells.length).setBackground('#fdf3f7');
      sh.setRowHeights(h + 1, n, 24);
    } else {
      sh.getRange(h + 1, 1).setValue('No data').setFontStyle('italic').setFontColor('#78909c');
    }
    return { hdrRow: h, first: h + 1, n: n, next: h + Math.max(n, 1) + 3 };
  };
  const colorDq = (t, col, list) => { if (t.n) sh.getRange(t.first, col, t.n, 1).setFontColors(list.map(x => [dqCol(x.dq)])).setFontWeight('bold'); };

  const PCT = '0.0"%"', INT = '#,##0', DQF = '+0.0;-0.0;0.0';
  const t1 = tbl(TABLES_TOP, 'BRAND-WISE  |  LEAD FREQUENCY MAPPED WITH LEAD QUALITY  (most repeat leads at the top)', '#ad1457',
    ['Brand', 'Unique leads', 'One brand only', 'Repeat leads (2+ brands)', 'Repeat %', '2 brands', '3 brands', '4+ brands', 'Avg brands / lead', 'Quality % (all)', 'Quality % (single brand)', 'Quality % (repeat leads)',
     'Quality diff: repeat - single (pts)', 'FTD unique leads', 'FTD repeat leads', 'Also came for (top 3 brands)'],
    V.brands.map(a => [a.name, a.uniq, a.n1, a.multi, v(a.pct), a.n2, a.n3, a.n4, r2(a.avg), v(a.qp), v(a.q1p), v(a.qmp), r2(a.dq), a.fU, a.fM,
                       a.top.slice(0, 3).map(p => p.name + ' (' + inr_(p.n) + ')').join(', ')]),
    [null, INT, INT, INT, PCT, INT, INT, INT, '0.00', PCT, PCT, PCT, DQF, INT, INT, null], [16]);
  colorDq(t1, 13, V.brands);
  const t2 = tbl(t1.next, 'SALES LEADER-WISE  |  LEAD FREQUENCY MAPPED WITH LEAD QUALITY  (most repeat leads at the top; a phone number counts once per leader)', '#6a1b9a',
    ['Sales Leader', 'Unique leads', 'One brand only', 'Repeat leads (2+ brands)', 'Repeat %', 'Avg brands / lead', 'Quality % (all)', 'Quality % (single brand)', 'Quality % (repeat leads)', 'Quality diff: repeat - single (pts)', 'Reading'],
    V.leaders.map(a => [a.name, a.uniq, a.n1, a.multi, v(a.pct), r2(a.avg), v(a.qp), v(a.q1p), v(a.qmp), r2(a.dq),
                        a.dq == null ? 'Too few repeat leads to compare' : (a.dq < -1 ? 'Repeat leads are weaker' : (a.dq > 1 ? 'Repeat leads are stronger' : 'Repeat leads are on par'))]),
    [null, INT, INT, INT, PCT, '0.00', PCT, PCT, PCT, DQF, null], [11]);
  colorDq(t2, 10, V.leaders);
  const t3 = tbl(t2.next, 'LEAD FREQUENCY BANDS  |  Quality % by the number of brands a lead came for', '#00695c',
    ['Brands the lead came for', 'Lead-brand entries', 'Share %', 'Quality leads', 'Quality %'],
    V.bands.map(b => [b.label, b.n, v(b.share), b.qp == null ? '' : b.q, v(b.qp)]), [null, INT, PCT, INT, PCT]);
  const t4 = tbl(t3.next, 'DAILY TREND (MTD)  |  repeat share and Quality % by day the lead was created', '#e65100',
    ['Day', 'Unique leads', 'Repeat leads', 'Repeat %', 'Quality % (all)', 'Quality % (repeat leads)'],
    V.days.map(d => [d.label, d.uniq, d.multi, v(d.pct), v(d.qp), v(d.qmp)]), [null, INT, INT, PCT, PCT, PCT]);
  const t5 = tbl(t4.next, 'MOST SHARED AUDIENCES  |  top brand pairs (leads that came for both brands)', '#1565c0',
    ['Brand pair', 'Leads in both', "% of first brand's unique leads", "First brand's unique leads"],
    V.pairs.slice(0, 15).map(p => [p.a + ' + ' + p.b, p.n, v(p.share), p.aUniq]), [null, INT, PCT, INT]);

  // ---- brand x brand matrix (row brand's leads that also came for the column brand), shaded by size
  const mb = V.mBrands, mn = mb.length;
  band(t5.next, '  BRAND x BRAND MATRIX  |  leads of the row brand that also came for the column brand (darker = more)', '#455a64', '#ffffff', 12, 30);
  const mh = t5.next + 1;
  let mEnd = mh + 1;
  if (mn) {
    sh.getRange(mh, 1, 1, mn + 1).setValues([['Row brand  \\  also came for'].concat(mb.map(b => b.name))]).setBackground('#37474f').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center').setWrap(true);
    sh.getRange(mh, 1).setHorizontalAlignment('left');
    sh.setRowHeight(mh, 44);
    let mx = 1;
    V.matrix.forEach(r => r.forEach(x => { if (x != null && x > mx) mx = x; }));
    const heat = n => {
      const t = Math.min(1, n / mx), mix = (a, b) => Math.round(a + (b - a) * t);
      return '#' + [mix(255, 173), mix(255, 20), mix(255, 87)].map(c => ('0' + c.toString(16)).slice(-2)).join('');
    };
    sh.getRange(mh + 1, 1, mn, mn + 1).setValues(V.matrix.map((r, i) => [mb[i].name].concat(r.map(x => x == null ? '-' : (x === 0 ? '' : x)))))
      .setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID).setHorizontalAlignment('center');
    sh.getRange(mh + 1, 2, mn, mn).setBackgrounds(V.matrix.map(r => r.map(x => x == null ? '#eceff1' : (x === 0 ? '#ffffff' : heat(x)))))
      .setNumberFormat('#,##0');
    sh.getRange(mh + 1, 1, mn, 1).setFontWeight('bold').setFontColor('#880e4f').setHorizontalAlignment('left');
    sh.setRowHeights(mh + 1, mn, 24);
    mEnd = mh + mn + 1;
  } else {
    sh.getRange(mh, 1).setValue('No brand pair found').setFontStyle('italic').setFontColor('#78909c');
  }
  const t6 = tbl(mEnd + 1, 'SALES LEADER x BRAND  |  biggest repeat-lead pools (a phone number counts once per leader and brand)', '#00838f',
    ['Sales Leader | Brand', 'Unique leads', 'Repeat leads (2+ brands)', 'Repeat %', 'Quality % (all)', 'Quality % (single brand)', 'Quality % (repeat leads)', 'Quality diff (pts)'],
    V.lb.filter(x => x.multi > 0).slice(0, 25).map(x => [x.leader + ' | ' + x.brand, x.uniq, x.multi, v(x.pct), v(x.qp), v(x.q1p), v(x.qmp), r2(x.dq)]),
    [null, INT, INT, PCT, PCT, PCT, PCT, DQF]);
  colorDq(t6, 8, V.lb.filter(x => x.multi > 0).slice(0, 25));
  sh.getRange(t6.next, 1).setValue('Notes: Lead Frequency of a lead = number of different brands the same phone number (last 10 digits of the TAT Source Sheet lead id) came for; a repeat lead has 2 or more. A repeat lead is counted under each of its brands in the brand table, so brand rows add up to more than the unique total; the leader table counts a phone number once per leader. ' +
    'Quality % = Quality leads x 100 / leads, where a lead is Quality if its Status is in the Quality list (TAT Source Sheet). All lead sources are included; leads without a phone number are not counted. The Lead Frequency column on the Leader / FTD / Brand Performance tabs counts the same leads per Leader x Brand x Lead Source.')
    .setFontStyle('italic').setFontColor('#78909c');

  // ---- charts
  const addChart = (type, title, ranges, row, col, colors, extra) => {
    let b = sh.newChart().setChartType(type);
    ranges.forEach(rg => { b = b.addRange(rg); });
    b = b.setNumHeaders(1).setPosition(row, col, 0, 0).setOption('title', title).setOption('width', 876).setOption('height', 380)
         .setOption('legend', { position: 'top' }).setOption('colors', colors).setOption('titleTextStyle', { fontSize: 14, bold: true });
    if (extra) Object.keys(extra).forEach(k => { b = b.setOption(k, extra[k]); });
    sh.insertChart(b.build());
  };
  const col = (t, c) => sh.getRange(t.hdrRow, c, t.n + 1, 1);
  const SINGLE = '#90a4ae', REPEAT = '#ad1457', QS = '#26a69a';
  if (t1.n > 0) {
    addChart(Charts.ChartType.COLUMN, 'Brand: one-brand leads vs repeat leads (2+ brands)', [col(t1, 1), col(t1, 3), col(t1, 4)], CH1, 1, [SINGLE, REPEAT], { isStacked: true });
    addChart(Charts.ChartType.COLUMN, 'Brand: Quality % of single-brand leads vs repeat leads', [col(t1, 1), col(t1, 11), col(t1, 12)], CH1, 9, [QS, REPEAT]);
    addChart(Charts.ChartType.BAR, 'Brand: repeat % (share of unique leads that came for 2+ brands)', [col(t1, 1), col(t1, 5)], CH4, 9, [REPEAT], { reverseCategories: true, legend: { position: 'none' } });
  }
  if (t2.n > 0) {
    addChart(Charts.ChartType.BAR, 'Sales Leader: one-brand leads vs repeat leads (2+ brands)', [col(t2, 1), col(t2, 3), col(t2, 4)], CH2, 1, [SINGLE, REPEAT], { isStacked: true, reverseCategories: true });
    addChart(Charts.ChartType.COLUMN, 'Sales Leader: Quality % of single-brand leads vs repeat leads', [col(t2, 1), col(t2, 8), col(t2, 9)], CH2, 9, [QS, REPEAT]);
  }
  if (t3.n > 0) {
    addChart(Charts.ChartType.COLUMN, 'Quality % by Lead Frequency (number of brands a lead came for)', [col(t3, 1), col(t3, 5)], CH3, 1, [REPEAT], { legend: { position: 'none' } });
    addChart(Charts.ChartType.PIE, 'Share of lead-brand entries by Lead Frequency', [col(t3, 1), col(t3, 2)], CH3, 9, ['#90a4ae', '#f48fb1', '#ad1457', '#6a1b9a'], { pieHole: 0.4, legend: { position: 'right' } });
  }
  if (t4.n > 1) addChart(Charts.ChartType.LINE, 'Daily trend: repeat % and Quality %', [col(t4, 1), col(t4, 4), col(t4, 5)], CH4, 1, [REPEAT, QS], { curveType: 'function' });
}

/** Renames old tabs (CFG.RENAME_TABS) so the existing tab, its position and its tab colour are kept. Does nothing if the new name already exists. */
function renameOldTabs_(out) {
  Object.keys(CFG.RENAME_TABS).forEach(oldName => {
    const s = out.getSheetByName(oldName);
    if (s && !out.getSheetByName(CFG.RENAME_TABS[oldName])) s.setName(CFG.RENAME_TABS[oldName]);
  });
}

/**
 * Deletes the tabs listed in CFG.REMOVE_TABS.
 * Safety: a tab is deleted only if cell A1 reads "Sales Leader Name" (the Leader Performance layout), and never if it is the last tab.
 */
function removeOldTabs_(out) {
  CFG.REMOVE_TABS.forEach(name => {
    const s = out.getSheetByName(name);
    if (!s || out.getSheets().length < 2) return;
    if (clean_(s.getRange(1, 1).getValue()) !== 'Sales Leader Name') return;
    out.deleteSheet(s);
  });
}

/** Tab order: Leader Performance, FTD Performance, Master Dashboard, Brand Performance, Lead Frequency Dashboard (any other tab stays after them). */
function orderTabs_(out) {
  removeOldTabs_(out);
  [CFG.OUT_TAB, CFG.FTD_TAB, CFG.DASH_TAB, CFG.BRAND_TAB, CFG.LF_TAB].forEach((name, i) => {
    const s = out.getSheetByName(name);
    if (s) { out.setActiveSheet(s); out.moveActiveSheet(i + 1); }
  });
  out.setActiveSheet(out.getSheetByName(CFG.DASH_TAB));   // open on the dashboard
}

/** Plain-language insights, most important first. Colour: green good, orange watch, red problem, blue info. */
function buildInsights_(mtd, ftd, mL, mB, fL, fB, ctx) {
  const G = '#1b5e20', O = '#e65100', R = '#b71c1c', B = '#0d47a1';
  const out = [];
  const headline = (label, T) => {
    const ach = T.target > 0 ? T.crm * 100 / T.target : null;
    const qp = T.crm > 0 ? T.quality * 100 / T.crm : null;
    const sp = T.budget > 0 ? T.spend * 100 / T.budget : null;
    const cpl = T.meta > 0 ? T.spend / T.meta : null;
    const cpql = T.quality > 0 ? T.spend / T.quality : null;
    const c = ach == null ? B : (ach >= 100 ? G : (ach >= 50 ? O : R));
    return { c: c, t: label + ': CRM leads ' + inr_(T.crm) + ' vs target ' + inr_(T.target) + (ach == null ? '' : ' (' + p1_(ach) + '%)') +
      '. Quality leads ' + inr_(T.quality) + (qp == null ? '' : ' (' + p1_(qp) + '% of CRM)') +
      '. Meta spend Rs ' + inr_(T.spend) + (sp == null ? '' : ' = ' + p1_(sp) + '% of budget Rs ' + inr_(T.budget)) +
      (cpl == null ? '' : '. CPL Rs ' + inr_(cpl)) + (cpql == null ? '' : ', cost per quality lead Rs ' + inr_(cpql)) + '.' };
  };
  out.push(headline('MTD', mtd.totals));
  out.push(headline('FTD', ftd.totals));

  const names = (arr, f) => arr.map(f).join(', ');
  const withT = mL.filter(a => a.target > 0);
  if (withT.length) {
    const behind = withT.filter(a => a.crm < a.target), crit = withT.filter(a => a.crm < 0.5 * a.target);
    const worst = withT.slice().sort((a, b) => a.ach - b.ach).slice(0, 3);
    out.push({ c: crit.length ? R : (behind.length ? O : G),
      t: 'MTD leaders: ' + (withT.length - behind.length) + ' of ' + withT.length + ' at or above target; ' + crit.length +
         ' below 50% of target. Lowest CRM achievement: ' + names(worst, a => a.name + ' ' + p1_(a.ach) + '%') + '.' });
    const best = withT.slice().sort((a, b) => b.ach - a.ach).slice(0, 3);
    out.push({ c: G, t: 'Best CRM achievement (MTD): ' + names(best, a => a.name + ' ' + p1_(a.ach) + '%') + '.' });
  }
  const qL = mL.filter(a => a.crm >= 50 && a.qpct != null);
  if (qL.length >= 2) {
    const hi = qL.slice().sort((a, b) => b.qpct - a.qpct).slice(0, 3), lo = qL.slice().sort((a, b) => a.qpct - b.qpct).slice(0, 3);
    out.push({ c: B, t: 'Qualified Lead % (MTD, leaders with 50+ CRM leads): highest ' + names(hi, a => a.name + ' ' + p1_(a.qpct) + '%') +
      '; lowest ' + names(lo, a => a.name + ' ' + p1_(a.qpct) + '%') + '.' });
  }
  const overB = mB.filter(a => a.over && a.budget > 0).sort((a, b) => (b.spend - b.budget) - (a.spend - a.budget));
  out.push(overB.length
    ? { c: R, t: 'Over budget (MTD): ' + overB.length + ' brand(s). Largest: ' + names(overB.slice(0, 3), a => a.name + ' +Rs ' + inr_(a.spend - a.budget) + ' (' + p1_(a.spPct) + '% of budget)') + '.' }
    : { c: G, t: 'No brand is over its MTD budget.' });
  const gap = mB.filter(a => a.meta > 0).map(a => ({ a: a, g: (a.meta - a.crm) * 100 / a.meta })).sort((x, y) => y.g - x.g).slice(0, 3);
  if (gap.length) {
    out.push({ c: O, t: 'Biggest Meta-to-CRM gap (MTD): ' + names(gap, x => x.a.name + ' (Meta ' + inr_(x.a.meta) + ' vs CRM ' + inr_(x.a.crm) + ', ' + p1_(x.g) + '% not in CRM Facebook)') +
      '. Meta counts all lead sources; CRM counts Facebook only.' });
  }
  const cq = mB.filter(a => a.cpql != null && a.quality >= 5).sort((a, b) => a.cpql - b.cpql);
  if (cq.length >= 2) {
    out.push({ c: B, t: 'Cost per quality lead (MTD): lowest ' + cq[0].name + ' Rs ' + inr_(cq[0].cpql) +
      '; highest ' + cq[cq.length - 1].name + ' Rs ' + inr_(cq[cq.length - 1].cpql) + '.' });
  }
  const fT = fL.filter(a => a.target > 0), fCrit = fT.filter(a => a.crm < 0.5 * a.target);
  const fOver = fB.filter(a => a.over && a.budget > 0).sort((a, b) => (b.spend - b.budget) - (a.spend - a.budget));
  out.push({ c: (fCrit.length || fOver.length) ? O : G,
    t: 'FTD (' + ctx.fmt(ctx.reportDate, 'd MMM') + '): ' + fT.filter(a => a.crm >= a.target).length + ' of ' + fT.length +
       ' leaders hit their day target; ' + fCrit.length + ' below 50%. ' +
       (fOver.length ? 'Brands over the day budget: ' + names(fOver.slice(0, 3), a => a.name) + '.' : 'No brand over the day budget.') });
  const tot = mtd.allCounted || 1, S = mtd.srcTotals;
  out.push({ c: B, t: 'Lead source mix (all CRM leads, MTD): Facebook ' + p1_(S['Facebook'] * 100 / tot) + '% | Website ' + p1_(S['Website'] * 100 / tot) +
    '% | Whatsapp Cloud API ' + p1_(S['Whatsapp Cloud API'] * 100 / tot) + '% | Other ' + p1_(S['Other'] * 100 / tot) + '%.' });
  const bad = mtd.checks.filter(c => !c.ok).length + ftd.checks.filter(c => !c.ok).length;
  out.push({ c: bad ? O : G, t: bad ? bad + ' data check(s) need attention. See the DATA QUALITY & SYNC CHECKS section below.' : 'All data checks passed: targets, Meta leads, spend and CRM counts tie to the Master.' });
  return out;
}

/* ====================================================================================================
   PART 2: MTM-TRENDS (two extra tabs)
   ==================================================================================================== */

/**
 * MTM-TRENDS (Month-To-Month trends)  -  BRAND-WISE performance and gap analysis, Sales vs Performance Marketing.
 *
 * Creates ONLY two tabs and never touches Leader Performance, FTD Performance or Master Dashboard:
 *   MTM-Trends            : Brand Name | Sales Leader Name | Total Number of Leads | Number of Quality Leads | Quality Leads % | CPL (Rs) |
 *                           TAT (avg working hrs) | TAT within 30 min % | Leads measured for TAT | Target CPL (Rs) | Gap Owner | Where is the gap
 *                           (brand total rows and a grand total), plus the regression analysis (Quality ~ TAT) and its checks.
 *   MTM-Trends Dashboard  : tiles, Sales-vs-Performance-Marketing scorecard, insights, charts and tables.
 *
 * Menu: Performance > Refresh MTM-Trends (2 tabs)   (manual only, like the rest of the project).
 *
 * Sources (all figures are MTD = 1st of the month to the Master's report date):
 *   Total Number of Leads / Number of Quality Leads / Quality Leads % : exactly the Leader Performance tab (Facebook CRM leads of
 *                           Master > CRM_Dump; Quality = Status in CFG.QUALITY_STATUSES; % = Quality x 100 / Total Number of Leads).
 *   CPL / Target CPL      : Master PM Report v5 > "MTD Brand wise" column D (CPL) and column AB (Target CPL). Brand level; a leader or grand
 *                           total is the average of its brands' CPL weighted by Meta leads.
 *   TAT (turn-around time): Daily Brand-Wise TAT Source Sheet > "Source Data". Working time between "Created On" and "First Attempted
 *                           Call": working hours 10:00-19:00 IST (MTM.WORK_START / WORK_END), no Sundays or Master holidays; a lead created
 *                           outside working hours starts its clock at the next 10:00; target = Master Settings B18 (30 minutes).
 *   Assignee -> Sales Leader and lead brand -> report brand : the Master's Roster and Maps (same as the Leader Performance tab).
 *
 * REGRESSION ANALYSIS (Dependent variable = Quality, Independent variable = TAT)
 *   Observation = one called, measured lead. Quality = 1 if the lead's Status is a Quality status, else 0. TAT = working hours to the
 *   first call. Model: Quality = brand effect + beta x TAT (linear probability model with brand fixed effects, heteroskedasticity-robust
 *   standard errors). beta is the change in the chance of a Quality Lead for each extra working hour before the first call, with every
 *   brand compared only with itself, so differences in lead quality between brands cannot be mistaken for the effect of call speed.
 *   Pooled (no brand adjustment) results are shown as a cross-check. This shows an association; it does not by itself prove cause.
 *
 * GAP ANALYSIS (per brand, leader-brand row, leader total and grand total)
 *   Quality of called leads   = Quality % / call coverage (leads that were never called cannot become Quality Leads).
 *   Quality lost: never called = Quality of called leads - Quality %.                                   (Sales)
 *   Quality lost: slow TAT     = |beta| x (average TAT - TAT target), only for a negative, significant beta (p < 0.05).   (Sales)
 *   Quality at target TAT      = Quality of called leads + Quality lost to slow TAT: what the row would deliver if every lead were
 *                                called within the target.
 *   Lead-quality gap (pts)     = portfolio "Quality at target TAT" minus the row's: leads weaker than the portfolio even with the same
 *                                call speed and coverage, so a Performance Marketing issue. A CPL above Target CPL is also a Performance Marketing gap.
 *   Gap Owner: Sales (either Sales loss >= MTM.GAP_MIN_PTS, or most measured leads never called), Performance Marketing (lead-quality gap
 *   >= GAP_MIN_PTS or CPL above target), Both, On track. Rows with fewer than MTM.MIN_LEADS leads are not judged.
 */
const MTM = {
  TAB:          'MTM-Trends',
  DASH_TAB:     'MTM-Trends Dashboard',
  TAT_SHEET_ID: 'PASTE_TAT_SOURCE_SHEET_ID',   // Daily Brand-Wise TAT Source Sheet
  TAT_TAB:      'Source Data',
  KEEP_HISTORY: true,        // true = remember each month so the next months appear side by side (Month-To-Month)
  MAX_MONTHS:   6,           // how many months are kept and shown
  MIN_LEADS:    10,          // rows with fewer leads are not judged good or bad
  GAP_MIN_PTS:  1.0,         // a gap smaller than this many Quality points is not flagged
  REG_ALPHA:    0.05,        // significance level of the regression
  BRAND_ONCE:   true,        // true = show each brand name once; false = repeat it on every row
  WORK_START:   10,          // organisation working hours (IST): TAT counts only time between 10:00 and 19:00, Monday to Saturday
  WORK_END:     19,
  TAT_WINDOW:   'ALL'        // 'ALL'    = every lead is measured; a lead created outside working hours starts its clock at the next 10:00
                             // 'MASTER' = only leads created between the Master's two TAT hours (Settings B19:B20, 10:30-18:30), as in the Master
};

/* ------------------------------ entry point ------------------------------ */

function refreshMtmTrends() {
  const ctx = loadContext_();                                   // Master settings, maps, CRM rows (read only)
  const mtd = computePeriod_(ctx, PERIODS.MTD);                 // same numbers as the Leader Performance tab (read only)
  const set = mtmSettings_(ctx);
  const tat = mtmTat_(ctx, set);
  const reg = mtmRegression_(tat.obs, set);                     // Quality ~ TAT (lead level, brand fixed effects)
  const cur = mtmCurrentMonth_(ctx, set, mtd, tat, reg);
  const months = mtmHistory_(cur);                              // previous months + current month
  const out = SpreadsheetApp.openById(CFG.OUT_SHEET_ID);
  const view = mtmBuildView_(ctx, set, months, mtd, tat, reg);
  mtmWriteTrends_(out, ctx, set, view);
  mtmWriteDashboard_(out, ctx, set, view);
  mtmOrderTabs_(out);
  out.toast('Refreshed: ' + MTM.TAB + ' and ' + MTM.DASH_TAB + ' (' + cur.label + ', ' + view.pairKeys.length + ' leader-brand rows).', 'MTM-Trends', 6);
}

/* ------------------------------ settings, maps, roster ------------------------------ */

const MTM_HR = 3600000, MTM_DAY = 86400000;

function mtmSettings_(ctx) {
  const master = ctx.master, fmt = ctx.fmt;
  const st = master.getSheetByName('Settings').getRange('A1:B52').getValues();
  const S = r => st[r - 1][1];
  const num = (v, d) => (v === '' || v === null || isNaN(Number(v))) ? d : Number(v);
  const set = {
    tatTarget: num(S(18), 0.5), fromHr: num(S(19), 10.5), toHr: num(S(20), 18.5), workStart: MTM.WORK_START, workEnd: MTM.WORK_END,
    sundayLeads: norm_(S(23)) !== 'n',
    poor: num(S(33), 0.7), good: num(S(34), 0.9), defCpl: num(S(13), 400),
    fwBrand: clean_(S(26)) || 'FW',
    exclSrc: new Set(list_(S(27))), exclCustom: new Set(list_(S(44))), exclPriority: new Set(list_(S(46)))
  };
  const ymd = d => fmt(d, 'yyyy-MM-dd');
  const dayNum = s => Date.UTC(+s.substr(0, 4), +s.substr(5, 2) - 1, +s.substr(8, 2)) / MTM_DAY;
  const rep = ymd(ctx.reportDate);
  set.monthKey = fmt(ctx.reportDate, 'yyyy-MM');
  set.monthLabel = fmt(ctx.reportDate, 'MMM yyyy');
  set.rangeLabel = '1 to ' + fmt(ctx.reportDate, 'd MMM');          // MTD range shown in the headers
  set.loWall = dayNum(set.monthKey + '-01') * MTM_DAY;                 // first day 00:00 (wall clock)
  set.hiWall = (dayNum(rep) + 1) * MTM_DAY;                            // end of the report date (exclusive)
  set.dayNum = dayNum;

  const maps = master.getSheetByName('Maps').getRange('A5:X400').getValues();
  set.brandMap = {}; set.leaderMap = {}; set.domainMap = {}; set.hol = new Set();
  maps.forEach(r => {
    if (norm_(r[0]) === 'telecrm' && clean_(r[1]) && clean_(r[2])) set.brandMap[norm_(r[1])] = clean_(r[2]);
    if (clean_(r[4]) && clean_(r[5])) set.leaderMap[norm_(r[4])] = clean_(r[5]);
    if (clean_(r[7]) && clean_(r[8])) set.domainMap[norm_(r[7])] = clean_(r[8]);
    if (r[19] instanceof Date) set.hol.add(dayNum(ymd(r[19])));
  });
  set.roster = {};                                                       // e-mail -> Sales Leader (Master > Roster B and J)
  master.getSheetByName('Roster').getRange('A2:J2000').getValues().forEach(r => {
    const e = norm_(r[1]);
    if (e && clean_(r[9])) set.roster[e] = clean_(r[9]);
  });
  return set;
}

/** Report brand of a CRM brand name: same rule as Master > Prep_Leads column A. */
function mtmBrand_(set, raw) {
  const b = clean_(raw);
  if (!b || b === '-') return 'Unattributed';
  const m = set.brandMap[norm_(b)];
  const out = m || (/^FW[_-]/i.test(b) ? set.fwBrand : b);
  return BRAND_FIX[norm_(out)] || out;
}

/** Report leader of an assignee e-mail: same rule as Master > Prep_Leads column B. */
function mtmLeader_(set, rawEmail) {
  const e = norm_(rawEmail);
  if (!e || e === '-') return 'Unassigned';
  const rl = set.roster[e];
  if (rl) return set.leaderMap[norm_(rl)] || rl;
  const dm = set.domainMap[e.split('@').pop()];
  return dm || 'No leader (not on roster)';
}

function mtmHm_(h) { return Math.floor(h) + ':' + ('0' + Math.round((h % 1) * 60)).slice(-2); }
/** Short text for the TAT rule used in headers and tiles. */
function mtmWinTxt_(set) {
  return MTM.TAT_WINDOW === 'MASTER' ? 'Leads created ' + mtmHm_(set.fromHr) + '-' + mtmHm_(set.toHr) : 'All leads (clock runs ' + mtmHm_(set.workStart) + '-' + mtmHm_(set.workEnd) + ' IST)';
}

/* ------------------------------ TAT from the TAT Source Sheet ------------------------------ */

/** Working minutes between two wall-clock times (ms): only 'workStart'-'workEnd' on days that are not Sunday or a holiday. */
function mtmWorkMin_(s, e, set) {
  if (!(e > s)) return 0;
  let total = 0;
  const d0 = Math.floor(s / MTM_DAY), d1 = Math.floor(e / MTM_DAY);
  for (let d = d0; d <= d1 && d - d0 < 400; d++) {
    if ((d + 4) % 7 === 0 || set.hol.has(d)) continue;                  // Sunday (day 0 = Thursday 1 Jan 1970) or holiday
    const lo = Math.max(s, d * MTM_DAY + set.workStart * MTM_HR), hi = Math.min(e, d * MTM_DAY + set.workEnd * MTM_HR);
    if (hi > lo) total += (hi - lo) / 60000;
  }
  return total;
}

function mtmTat_(ctx, set) {
  const book = SpreadsheetApp.openById(MTM.TAT_SHEET_ID);
  const sh = book.getSheetByName(MTM.TAT_TAB);
  if (!sh) throw new Error('Tab "' + MTM.TAT_TAB + '" was not found in the Daily Brand-Wise TAT Source Sheet. Run its "Refresh data" first.');
  const nRows = sh.getLastRow() - 1;
  if (nRows < 1) throw new Error('The TAT Source Sheet tab "' + MTM.TAT_TAB + '" has no data. Run its "Refresh data" first.');
  const tz = book.getSpreadsheetTimeZone();
  const header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(norm_);
  const colOf = name => header.indexOf(norm_(name));
  const need = ['Created On', 'First Attempted Call', 'Assignee emailid', 'Brand', 'Lead Source'];
  need.forEach(n => { if (colOf(n) < 0) throw new Error('Column "' + n + '" is missing in the TAT Source Sheet tab "' + MTM.TAT_TAB + '".'); });
  const read = name => sh.getRange(2, colOf(name) + 1, nRows, 1).getValues();
  const cCreated = read('Created On'), cFirst = read('First Attempted Call'), cMail = read('Assignee emailid'),
        cBrand = read('Brand'), cSrc = read('Lead Source');
  const needCustom = set.exclCustom.size > 0 && colOf('Custom lead source') >= 0;
  const needPrio = set.exclPriority.size > 0 && colOf('Priority label') >= 0;
  const cCustom = needCustom ? read('Custom lead source') : null, cPrio = needPrio ? read('Priority label') : null;
  const cStatus = colOf('Status') >= 0 ? read('Status') : null;           // for the regression (Quality = 1 / 0)
  const obs = { ok: !!cStatus, y: [], x: [], g: [], names: [], idx: {} };

  const wall = d => {                                                   // wall-clock time of a sheet date, as ms
    const s = Utilities.formatDate(d, tz, 'yyyy-MM-dd HH:mm:ss');
    return Date.UTC(+s.substr(0, 4), +s.substr(5, 2) - 1, +s.substr(8, 2), +s.substr(11, 2), +s.substr(14, 2), +s.substr(17, 2));
  };
  const margin = 36 * MTM_HR;
  // snapshot time of the TAT sheet = newest "created" or "first call" time in the data. A lead that is still not called is a miss
  // only when its working-time clock has already run past the target; otherwise it is "pending".
  let maxT = 0;
  for (let i = 0; i < nRows; i++) {
    const a1 = cCreated[i][0], b1 = cFirst[i][0];
    if (a1 instanceof Date && a1.getTime() > maxT) maxT = a1.getTime();
    if (b1 instanceof Date && b1.getTime() > maxT) maxT = b1.getTime();
  }
  const asOf = maxT ? wall(new Date(maxT)) : set.hiWall;
  const byKey = {};
  const st = { rows: nRows, inMonth: 0, notSource: 0, hidden: 0, unassigned: 0, counted: 0, eligible: 0, called: 0, within: 0,
               sumH: 0, outsideWindow: 0, beforeCreated: 0, unreadable: 0, pending: 0, asOf: asOf };
  for (let i = 0; i < nRows; i++) {
    const cd = cCreated[i][0];
    if (!(cd instanceof Date)) { if (clean_(cd) !== '') st.unreadable++; continue; }
    const t = cd.getTime();
    if (t < set.loWall - margin || t > set.hiWall + margin) continue;   // cheap pre-filter before the exact wall-clock test
    const w = wall(cd);
    if (w < set.loWall || w >= set.hiWall) continue;
    st.inMonth++;
    const rawSrc = clean_(cSrc[i][0]);
    if (set.exclSrc.has(norm_(rawSrc)) || !ctx.incSrc.has(norm_(canonSource_(rawSrc)))) { st.notSource++; continue; }
    if (needCustom && set.exclCustom.has(norm_(cCustom[i][0]))) { st.notSource++; continue; }
    if (needPrio && set.exclPriority.has(norm_(cPrio[i][0]))) { st.notSource++; continue; }
    const brand = mtmBrand_(set, cBrand[i][0]);
    if (ctx.hidden.has(norm_(brand))) { st.hidden++; continue; }
    const leader = mtmLeader_(set, cMail[i][0]);
    if (ctx.exLead.has(norm_(leader))) { st.unassigned++; continue; }
    st.counted++;
    const key = norm_(leader) + '|' + norm_(brand);
    const a = byKey[key] || (byKey[key] = { leader: leader, brand: brand, leads: 0, elig: 0, called: 0, within: 0, sumH: 0 });
    a.leads++;
    const tod = (w % MTM_DAY) / MTM_HR;
    const dnum = Math.floor(w / MTM_DAY);
    const workDay = (dnum + 4) % 7 !== 0 && !set.hol.has(dnum);
    if (MTM.TAT_WINDOW === 'MASTER' && (tod < set.fromHr || tod > set.toHr || (!set.sundayLeads && !workDay))) { st.outsideWindow++; continue; }   // not measured
    const fc = cFirst[i][0];
    if (!(fc instanceof Date)) {                                          // not called yet
      if (mtmWorkMin_(w, asOf, set) < set.tatTarget * 60) { st.pending++; continue; }   // its clock has not reached the target yet: not a miss
      a.elig++; st.eligible++;                                            // clock has run out: counts against the target
      continue;
    }
    const fw = wall(fc);
    if (fw < w) { st.beforeCreated++; continue; }                         // first call before creation: data issue, not measured
    a.elig++; st.eligible++;
    const hrs = mtmWorkMin_(w, fw, set) / 60;
    a.called++; a.sumH += hrs; st.called++; st.sumH += hrs;
    if (cStatus) {                                                        // one observation for the regression
      const bk = norm_(brand);
      if (!(bk in obs.idx)) { obs.idx[bk] = obs.names.length; obs.names.push(brand); }
      obs.y.push(ctx.qualSet.has(normStatus_(cStatus[i][0])) ? 1 : 0); obs.x.push(hrs); obs.g.push(obs.idx[bk]);
    }
    if (hrs <= set.tatTarget + 1e-9) { a.within++; st.within++; }
  }
  return { byKey: byKey, stats: st, obs: obs };
}

/* ------------------------------ statistics (t distribution) ------------------------------ */

function mtmLnGamma_(x) {
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
             12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - mtmLnGamma_(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

function mtmBetaCf_(a, b, x) {
  const FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 3e-14) break;
  }
  return h;
}

/** Regularised incomplete beta function I_x(a, b). */
function mtmIbeta_(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(mtmLnGamma_(a + b) - mtmLnGamma_(a) - mtmLnGamma_(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * mtmBetaCf_(a, b, x) / a : 1 - bt * mtmBetaCf_(b, a, 1 - x) / b;
}

/** Two-sided p-value of a t statistic with df degrees of freedom. */
function mtmTP_(t, df) {
  if (!isFinite(t)) return 0;
  return mtmIbeta_(df / (df + t * t), df / 2, 0.5);
}

/** Critical t value for a two-sided test at level alpha. */
function mtmTCrit_(df, alpha) {
  let lo = 0, hi = 60;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (mtmTP_(mid, df) > alpha) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/**
 * Regression of Quality (1/0) on TAT (working hours), one observation per called lead.
 *  - Main model: brand fixed effects (each brand compared only with itself), robust (HC1) standard errors.
 *  - Cross-check: pooled model without brand effects.
 * beta is the change in the probability of a Quality Lead per extra working hour; the pts values are beta x 100.
 */
function mtmRegression_(obs, set) {
  const n = obs.y.length, G = obs.names.length;
  const base = { ok: false, n: n, groups: G, note: '' };
  if (!obs.ok) { base.note = 'The TAT Source Sheet has no "Status" column, so Quality cannot be regressed on TAT.'; return base; }
  if (n < 30 || G < 1) { base.note = 'Fewer than 30 called leads; a regression would not be reliable.'; return base; }
  const sx = new Array(G).fill(0), sy = new Array(G).fill(0), cnt = new Array(G).fill(0);
  let tx = 0, ty = 0;
  for (let i = 0; i < n; i++) { sx[obs.g[i]] += obs.x[i]; sy[obs.g[i]] += obs.y[i]; cnt[obs.g[i]]++; tx += obs.x[i]; ty += obs.y[i]; }
  const xb = tx / n, yb = ty / n;
  // within (brand fixed effects)
  let Sxx = 0, Sxy = 0, Syy = 0;
  for (let i = 0; i < n; i++) {
    const g = obs.g[i], xt = obs.x[i] - sx[g] / cnt[g], yt = obs.y[i] - sy[g] / cnt[g];
    Sxx += xt * xt; Sxy += xt * yt; Syy += yt * yt;
  }
  if (!(Sxx > 0) || !(Syy > 0)) { base.note = 'TAT does not vary enough to run a regression.'; return base; }
  const beta = Sxy / Sxx, df = n - G - 1;
  let sse = 0, meat = 0;
  for (let i = 0; i < n; i++) {
    const g = obs.g[i], xt = obs.x[i] - sx[g] / cnt[g], yt = obs.y[i] - sy[g] / cnt[g], e = yt - beta * xt;
    sse += e * e; meat += xt * xt * e * e;
  }
  const se = Math.sqrt((n / df) * meat / (Sxx * Sxx));
  const t = se > 0 ? beta / se : 0;
  const p = mtmTP_(t, df), tc = mtmTCrit_(df, 0.05);
  // pooled
  let pxx = 0, pxy = 0, pyy = 0;
  for (let i = 0; i < n; i++) { const xt = obs.x[i] - xb, yt = obs.y[i] - yb; pxx += xt * xt; pxy += xt * yt; pyy += yt * yt; }
  const bP = pxy / pxx;
  let pmeat = 0;
  for (let i = 0; i < n; i++) { const xt = obs.x[i] - xb, e = (obs.y[i] - yb) - bP * xt; pmeat += xt * xt * e * e; }
  const seP = Math.sqrt((n / (n - 2)) * pmeat / (pxx * pxx)), tP = seP > 0 ? bP / seP : 0;
  // Quality by TAT band
  const T0 = set.tatTarget, edges = [T0, 2, 4, 8, 16];
  const labels = ['Up to ' + Math.round(T0 * 60) + ' min', Math.round(T0 * 60) + ' min - 2 h', '2 - 4 h', '4 - 8 h', '8 - 16 h', 'Over 16 h'];
  const bc = [0, 0, 0, 0, 0, 0], bq = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    let k = 0; while (k < edges.length && obs.x[i] > edges[k]) k++;
    bc[k]++; bq[k] += obs.y[i];
  }
  return {
    ok: true, n: n, groups: G, df: df, note: '',
    beta: beta, se: se, t: t, p: p, ci: [beta - tc * se, beta + tc * se],
    r2w: Syy > 0 ? 1 - sse / Syy : 0, sig: p < MTM.REG_ALPHA, negative: beta < 0,
    betaP: bP, seP: seP, tP: tP, pP: mtmTP_(tP, n - 2), r2P: (pxy * pxy) / (pxx * pyy),
    meanQ: yb, meanT: xb,
    bands: labels.map((l, k) => ({ label: l, n: bc[k], q: bq[k], pct: bc[k] > 0 ? bq[k] * 100 / bc[k] : '' }))
  };
}

/* ------------------------------ month data ------------------------------ */

function mtmCpl_(ctx) {
  const rows = ctx.master.getSheetByName(PERIODS.MTD.brandTab).getRange('A5:AB80').getValues();
  const o = {};
  for (const r of rows) {
    const b = clean_(r[1]);
    if (!b) continue;
    if (norm_(b) === 'total') break;
    const cpl = Number(r[3]), tc = Number(r[27]);
    o[norm_(b)] = { cpl: cpl > 0 ? cpl : '', tcpl: tc > 0 ? tc : '' };
  }
  return o;
}

/** One entry per Leader x Brand: [leader, brand, quality, crm, cpl, metaLeads, eligible, called, within, sumHrs, targetCpl] */
function mtmCurrentMonth_(ctx, set, mtd, tat, reg) {
  const cpl = mtmCpl_(ctx);
  const rows = [];
  let matched = 0;
  mtd.pairRows.forEach(p => {
    if (p.noLeader) return;                                   // Meta leads without a leader are not a Sales Leader row
    const key = norm_(p.leader) + '|' + norm_(p.brand);
    const t = tat.byKey[key] || { elig: 0, called: 0, within: 0, sumH: 0, leads: 0 };
    matched += t.leads || 0;
    const c = cpl[norm_(p.brand)] || { cpl: '', tcpl: '' };
    rows.push([p.leader, p.brand, p.quality, p.crm, c.cpl, Math.round(p.metaLeads), t.elig, t.called, t.within,
               Math.round(t.sumH * 100) / 100, c.tcpl === '' ? set.defCpl : c.tcpl]);
  });
  tat.stats.matchedToPairs = matched;
  tat.stats.notMatched = tat.stats.counted - matched;
  const rg = reg && reg.ok ? { beta: reg.beta, p: reg.p, n: reg.n } : null;
  return { key: set.monthKey, label: set.monthLabel, range: set.rangeLabel, rows: rows, reg: rg };
}

/* history: every refresh stores the month in the document properties (chunks of 8,000 characters) */

function mtmProps_() { try { return PropertiesService.getDocumentProperties(); } catch (e) { return null; } }

function mtmHistory_(cur) {
  const P = MTM.KEEP_HISTORY ? mtmProps_() : null;
  if (!P) return [cur];
  let idx = {};
  try { idx = JSON.parse(P.getProperty('mtm_index') || '{}'); } catch (e) { idx = {}; }
  const all = P.getProperties();
  const months = [];
  Object.keys(idx).sort().forEach(k => {
    if (k === cur.key) return;
    let s = '';
    for (let i = 0; i < idx[k].chunks; i++) s += all['mtm_' + k + '_' + i] || '';
    try { months.push({ key: k, label: idx[k].label, range: idx[k].range || '', reg: idx[k].reg || null, rows: JSON.parse(s) }); } catch (e) { /* damaged month: skipped */ }
  });
  months.push(cur);
  months.sort((a, b) => a.key < b.key ? -1 : 1);
  const keep = months.slice(-MTM.MAX_MONTHS);
  // save
  const toSet = {}, newIdx = {};
  keep.forEach(m => {
    const s = JSON.stringify(m.rows);
    const n = Math.ceil(s.length / 8000);
    for (let i = 0; i < n; i++) toSet['mtm_' + m.key + '_' + i] = s.substr(i * 8000, 8000);
    newIdx[m.key] = { label: m.label, range: m.range || '', reg: m.reg || null, chunks: n };
  });
  Object.keys(all).forEach(k => { if (k.indexOf('mtm_') === 0 && k !== 'mtm_index' && !(k in toSet)) P.deleteProperty(k); });
  toSet['mtm_index'] = JSON.stringify(newIdx);
  P.setProperties(toSet);
  return keep;
}

/* ------------------------------ metrics and gap rules ------------------------------ */

/** Metrics of a group of month rows (array of the 11-field arrays). */
function mtmMetrics_(items) {
  const m = { q: 0, crm: 0, meta: 0, elig: 0, called: 0, within: 0, sumH: 0 };
  let wCpl = 0, wMeta = 0, wT = 0, plain = [], plainT = [];
  items.forEach(r => {
    m.q += r[2]; m.crm += r[3]; m.meta += r[5]; m.elig += r[6]; m.called += r[7]; m.within += r[8]; m.sumH += r[9];
    if (r[4] !== '') { plain.push(r[4]); if (r[5] > 0) { wCpl += r[4] * r[5]; wMeta += r[5]; } }
    if (r[10] !== '' && r[4] !== '') { plainT.push(r[10]); if (r[5] > 0) wT += r[10] * r[5]; }
  });
  m.qp = m.crm > 0 ? m.q * 100 / m.crm : '';
  m.cpl = wMeta > 0 ? wCpl / wMeta : (plain.length ? plain.reduce((a, b) => a + b, 0) / plain.length : '');
  m.tcpl = wMeta > 0 ? wT / wMeta : (plainT.length ? plainT.reduce((a, b) => a + b, 0) / plainT.length : '');
  m.tat = m.called > 0 ? m.sumH / m.called : '';
  m.tp = m.elig > 0 ? m.within * 100 / m.elig : '';
  return m;
}

/** Quality points lost to slow TAT (regression): |beta| x (average TAT - target), only for a negative, significant beta. */
function mtmSalesLoss_(m, reg, set) {
  if (!reg || !reg.ok || !reg.negative || !reg.sig || m.tat === '') return 0;
  return -reg.beta * 100 * Math.max(0, m.tat - set.tatTarget);
}

/**
 * Potential Quality % of a row = what it would deliver if every lead got a first call within the TAT target.
 *   Quality of called leads  = Quality % / call coverage (leads that were never called cannot become Quality Leads)
 *   Lost to leads never called = Quality of called leads - Quality %
 *   Lost to slow TAT           = regression: |beta| x (average TAT - target)
 * Needs at least MTM.MIN_LEADS called leads.
 */
function mtmPot_(m, reg, set) {
  const none = { qc: '', noCall: 0, tatLoss: 0, pot: '' };
  if (m.qp === '' || m.elig <= 0 || m.called < MTM.MIN_LEADS) return none;
  const cov = m.called / m.elig;
  const qc = Math.min(100, m.qp / cov);
  const tatLoss = mtmSalesLoss_(m, reg, set);
  return { qc: qc, noCall: qc - m.qp, tatLoss: tatLoss, pot: qc + tatLoss };
}

/**
 * Gap analysis of one row. benchPot = the portfolio's Potential Quality % ('' when unknown).
 * Returns the gap owner, the explanation and the regression-based numbers.
 */
function mtmGap_(m, reg, benchPot, set) {
  const p = mtmPot_(m, reg, set);
  const out = { noCall: p.noCall, tatLoss: p.tatLoss, loss: p.noCall + p.tatLoss, pot: p.pot, lq: 0, owner: 'Too few leads', text: 'Fewer than ' + MTM.MIN_LEADS + ' leads' };
  if (!(m.crm >= MTM.MIN_LEADS && m.qp !== '')) return out;
  const lq = benchPot !== '' && p.pot !== '' ? Math.max(0, benchPot - p.pot) : 0;
  out.lq = lq;
  const cplOver = m.cpl !== '' && m.tcpl !== '' && m.cpl > m.tcpl + 0.5;
  const uncalled = m.elig - m.called;
  const noQ = p.pot === '' && m.elig >= MTM.MIN_LEADS && uncalled / m.elig >= 0.5;        // most leads never got a first call
  const salesTat = m.elig >= MTM.MIN_LEADS && p.tatLoss >= MTM.GAP_MIN_PTS;
  const salesNo = m.elig >= MTM.MIN_LEADS && p.noCall >= MTM.GAP_MIN_PTS;
  const sales = salesTat || salesNo || noQ;
  const mkt = cplOver || lq >= MTM.GAP_MIN_PTS;
  const tags = [];
  if (noQ) tags.push('Sales: ' + uncalled + ' of ' + m.elig + ' measured leads never got a first call, so lead quality cannot be judged');
  if (salesNo) tags.push('Sales: ' + uncalled + ' of ' + m.elig + ' measured leads (' + p1_(uncalled * 100 / m.elig) + '%) never got a first call, costing about ' + p1_(p.noCall) + ' Quality pts');
  if (salesTat) tags.push('Sales: average TAT ' + p1_(m.tat) + ' working hrs (target ' + p1_(set.tatTarget) + ') costs about ' + p1_(p.tatLoss) + ' Quality pts');
  if (sales && p.pot !== '' && tags.length) tags[tags.length - 1] += ' (Quality ' + p1_(m.qp) + '% could be ' + p1_(p.pot) + '%)';
  if (lq >= MTM.GAP_MIN_PTS) tags.push('Marketing: lead quality is ' + p1_(lq) + ' pts below the portfolio at equal call speed and coverage');
  if (cplOver) tags.push('Marketing: CPL Rs ' + inr_(m.cpl) + ' vs target Rs ' + inr_(m.tcpl));
  out.owner = sales && mkt ? 'Both' : (sales ? 'Sales' : (mkt ? 'Performance Marketing' : 'On track'));
  out.text = tags.length ? tags.join('; ') : 'No gap found: Quality loss under ' + p1_(MTM.GAP_MIN_PTS) + ' pt, lead quality in line with the portfolio, CPL within target';
  return out;
}

/** Everything the two tabs show. */
function mtmBuildView_(ctx, set, months, mtd, tat, reg) {
  const cur = months[months.length - 1];
  const keyOf = r => norm_(r[0]) + '|' + norm_(r[1]);
  const byMonth = months.map(m => { const o = {}; m.rows.forEach(r => { o[keyOf(r)] = r; }); return o; });
  const names = {};
  for (let i = 0; i < months.length; i++) months[i].rows.forEach(r => { names[keyOf(r)] = { leader: r[0], brand: r[1] }; });
  months[months.length - 1].rows.forEach(r => { names[keyOf(r)] = { leader: r[0], brand: r[1] }; });
  const pairKeys = Object.keys(names).sort((a, b) =>
    names[a].brand.localeCompare(names[b].brand) || names[a].leader.localeCompare(names[b].leader));
  const brands = [], leaders = [];
  pairKeys.forEach(k => {
    if (brands.indexOf(names[k].brand) < 0) brands.push(names[k].brand);
    if (leaders.indexOf(names[k].leader) < 0) leaders.push(names[k].leader);
  });
  leaders.sort((a, b) => a.localeCompare(b));

  const metOf = keys => months.map((m, i) => {
    const items = keys.map(k => byMonth[i][k]).filter(Boolean);
    return items.length ? mtmMetrics_(items) : null;
  });
  const li = months.length - 1;
  const total = metOf(pairKeys);
  const tl = total[li];
  const benchPot = tl ? mtmPot_(tl, reg, set).pot : '';
  const gapOf = mm => mm[li] ? mtmGap_(mm[li], reg, benchPot, set) : null;

  const lines = [];
  brands.forEach(b => {
    const keys = pairKeys.filter(k => names[k].brand === b);
    keys.forEach((k, i) => {
      const mm = metOf([k]);
      lines.push({ type: 'pair', brand: b, leader: names[k].leader, first: i === 0, m: mm, gap: gapOf(mm) });
    });
    const bm = metOf(keys);
    lines.push({ type: 'brand', brand: b, leader: 'TOTAL: ' + b, m: bm, gap: gapOf(bm) });
  });
  lines.push({ type: 'total', brand: 'GRAND TOTAL', leader: '', m: total, gap: gapOf(total) });

  const brandRows = lines.filter(l => l.type === 'brand').map(l => ({ name: l.brand, m: l.m, gap: l.gap }));
  const leaderRows = leaders.map(ld => {
    const keys = pairKeys.filter(k => names[k].leader === ld);
    const mm = metOf(keys);
    return { name: ld, m: mm, gap: gapOf(mm) };
  });
  return { months: months, cur: cur, lines: lines, pairKeys: pairKeys, brands: brands, leaders: leaders, brandRows: brandRows, leaderRows: leaderRows,
           total: total, benchPot: benchPot, lastIdx: li, reg: reg, target: mtd.totals.target, metaTot: mtd.totals.meta,
           quality: mtd.totals.quality, crmTot: mtd.totals.crm, tat: tat };
}

/* ------------------------------ tab: MTM-Trends ------------------------------ */

function mtmWriteTrends_(out, ctx, set, V) {
  const SOLID = SpreadsheetApp.BorderStyle.SOLID;
  const sh = out.getSheetByName(MTM.TAB) || out.insertSheet(MTM.TAB);
  sh.getCharts().forEach(c => sh.removeChart(c));
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart();
  sh.clear();
  const NC2 = 17;                                                          // A:L main table, M spacer, N:Q regression-based gap
  if (sh.getMaxColumns() < NC2) sh.insertColumnsAfter(sh.getMaxColumns(), NC2 - sh.getMaxColumns());
  if (sh.getMaxRows() < 400) sh.insertRowsAfter(sh.getMaxRows(), 400 - sh.getMaxRows());
  const TATMIN = Math.round(set.tatTarget * 60);
  const li = V.lastIdx, R = V.reg;
  sh.getRange(1, 1, 400, NC2).setFontFamily('Roboto').setFontSize(10).setVerticalAlignment('middle').setBackground('#ffffff');
  sh.setHiddenGridlines(true);
  sh.setTabColor('#6a1b9a');

  const band = (row, text, bg, fg, size, height, c1, c2) => {
    sh.getRange(row, c1 || 1, 1, (c2 || NC2) - (c1 || 1) + 1).merge().setValue(text).setBackground(bg).setFontColor(fg).setFontWeight('bold').setFontSize(size)
      .setHorizontalAlignment('left').setVerticalAlignment('middle').setWrap(true);
    sh.setRowHeight(row, height);
  };
  band(1, '  MTM-TRENDS  |  BRAND-WISE PERFORMANCE AND GAP ANALYSIS: SALES vs PERFORMANCE MARKETING', '#4a148c', '#ffffff', 20, 44);
  band(2, '  MTD: ' + V.cur.label + ' (' + V.cur.range + ')   |   Report date: ' + ctx.fmt(ctx.reportDate, 'dd-MMM-yyyy') + '   |   Refreshed: ' + ctx.fmt(new Date(), 'dd-MMM-yyyy HH:mm') +
          '   |   Quality leads & CPL: Master PM Report v5   |   TAT: Daily Brand-Wise TAT Source Sheet   |   Facebook leads only', '#6a1b9a', '#f3e5f5', 10, 24);
  band(3, '  ALL FIGURES ARE MTD.   TAT = working time from lead creation to the first call attempt (working hours ' + mtmHm_(set.workStart) + '-' + mtmHm_(set.workEnd) +
          ' IST, Monday to Saturday; a lead created outside working hours starts at the next 10:00; target ' + TATMIN + ' min).   GAP ANALYSIS uses the regression Quality ~ TAT below: Sales gap = Quality points lost to leads never called and to slow first calls; ' +
          'Lead-quality gap = Quality below the portfolio at equal call speed and coverage; a CPL above target is also a Performance Marketing gap.',
       '#f3e5f5', '#4a148c', 9, 34);
  sh.setRowHeight(4, 8);

  // group header (row 5) and column headers (row 6)
  const gh = new Array(NC2).fill(''), hd = new Array(NC2).fill('');
  gh[0] = 'BRAND-WISE PERFORMANCE AND GAP ANALYSIS  -  MTD ' + V.cur.label.toUpperCase();
  gh[13] = 'REGRESSION-BASED GAP (Quality ~ TAT)';
  const heads = ['Brand Name', 'Sales Leader Name', 'Total Number of Leads', 'Number of Quality Leads', 'Quality Leads %', 'CPL (Rs)', 'TAT (avg working hrs)',
                 'TAT within ' + TATMIN + ' min %', 'Leads measured for TAT', 'Target CPL (Rs)', 'Gap Owner', 'Where is the gap'];
  heads.forEach((t, j) => { hd[j] = t; });
  hd[13] = 'Quality lost: leads never called (pts)'; hd[14] = 'Quality lost: slow TAT (pts)'; hd[15] = 'Quality at target TAT (%)'; hd[16] = 'Lead-quality gap vs portfolio (pts)';
  sh.getRange(5, 1, 1, NC2).setValues([gh]).setFontWeight('bold').setFontColor('#ffffff').setHorizontalAlignment('center').setBackground('#37474f');
  sh.getRange(5, 1, 1, 12).merge().setBackground('#6a1b9a');
  sh.getRange(5, 14, 1, 4).merge().setBackground('#b71c1c');
  sh.getRange(6, 1, 1, NC2).setValues([hd]).setBackground('#263238').setFontColor('#ffffff').setFontWeight('bold').setWrap(true).setHorizontalAlignment('center');
  sh.getRange(6, 1, 1, 2).setHorizontalAlignment('left');
  sh.getRange(6, 13).setBackground('#ffffff');
  sh.setRowHeight(5, 26); sh.setRowHeight(6, 46);

  // data rows
  const n = V.lines.length, first = 7;
  const vals = [], fonts = [], bgs = [], bolds = [];
  const ownerCol = { 'Sales': ['#ffcdd2', '#b71c1c'], 'Performance Marketing': ['#ffe0b2', '#e65100'], 'Both': ['#ef9a9a', '#7f0000'],
                     'On track': ['#c8e6c9', '#1b5e20'], 'Too few leads': ['#eceff1', '#546e7a'] };
  V.lines.forEach(l => {
    const row = new Array(NC2).fill(''), f = new Array(NC2).fill('#263238'), b = new Array(NC2).fill('#ffffff');
    const isP = l.type === 'pair';
    row[0] = isP ? ((MTM.BRAND_ONCE && !l.first) ? '' : l.brand) : (l.type === 'total' ? 'GRAND TOTAL' : '');
    row[1] = isP ? l.leader : (l.type === 'brand' ? l.leader : '');
    const m = l.m[li];
    if (m) {
      row[2] = m.crm; row[3] = m.q; row[4] = m.qp;
      row[5] = m.cpl === '' ? '' : Math.round(m.cpl * 100) / 100;
      row[6] = m.tat === '' ? '' : Math.round(m.tat * 100) / 100;
      row[7] = m.tp === '' ? '' : m.tp;
      row[8] = m.elig;
      row[9] = m.tcpl === '' ? '' : Math.round(m.tcpl * 100) / 100;
      if (m.qp !== '' && V.total[li] && V.total[li].qp !== '' && m.crm >= MTM.MIN_LEADS) f[4] = m.qp < V.total[li].qp - MTM.GAP_MIN_PTS ? '#b71c1c' : '#1b5e20';
      if (m.cpl !== '' && m.tcpl !== '' && m.cpl > m.tcpl + 0.5) f[5] = '#b71c1c';
      if (m.tp !== '' && m.elig >= MTM.MIN_LEADS) f[7] = m.tp < set.poor * 100 ? '#b71c1c' : (m.tp < set.good * 100 ? '#e65100' : '#1b5e20');
    }
    if (l.gap) {
      row[10] = l.gap.owner; row[11] = l.gap.text;
      const oc = ownerCol[l.gap.owner];
      b[10] = oc[0]; f[10] = oc[1];
      if (l.gap.owner !== 'Too few leads') {
        row[13] = Math.round(l.gap.noCall * 100) / 100;
        row[14] = Math.round(l.gap.tatLoss * 100) / 100;
        row[15] = l.gap.pot === '' ? '' : Math.round(l.gap.pot * 100) / 100;
        row[16] = Math.round(l.gap.lq * 100) / 100;
        f[13] = l.gap.noCall >= MTM.GAP_MIN_PTS ? '#b71c1c' : '#263238';
        f[14] = l.gap.tatLoss >= MTM.GAP_MIN_PTS ? '#b71c1c' : '#263238';
        f[16] = l.gap.lq >= MTM.GAP_MIN_PTS ? '#e65100' : '#263238';
      }
    }
    if (l.type === 'brand') { for (let c = 0; c < NC2; c++) if (c !== 12 && b[c] === '#ffffff') b[c] = '#ede7f6'; }
    if (l.type === 'total') { for (let c = 0; c < NC2; c++) if (c !== 12 && b[c] === '#ffffff') b[c] = '#d1c4e9'; }
    vals.push(row); fonts.push(f); bgs.push(b); bolds.push(isP ? 'normal' : 'bold');
  });
  sh.getRange(first, 1, n, NC2).setValues(vals).setFontColors(fonts).setBackgrounds(bgs)
    .setFontWeights(bolds.map(w => new Array(NC2).fill(w)));
  sh.getRange(first, 1, n, 12).setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
  sh.getRange(first, 14, n, 4).setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
  sh.getRange(first, 1, n, 1).setFontWeight('bold').setFontColor('#4a148c');
  sh.getRange(first, 3, n, 2).setNumberFormat('#,##0');
  sh.getRange(first, 5, n, 1).setNumberFormat('0.0"%"');
  sh.getRange(first, 6, n, 1).setNumberFormat('#,##0.00');
  sh.getRange(first, 7, n, 1).setNumberFormat('0.0');
  sh.getRange(first, 8, n, 1).setNumberFormat('0.0"%"');
  sh.getRange(first, 9, n, 1).setNumberFormat('#,##0');
  sh.getRange(first, 10, n, 1).setNumberFormat('#,##0.00');
  sh.getRange(first, 14, n, 4).setNumberFormat('0.0');
  sh.getRange(first, 3, n, 8).setHorizontalAlignment('center');
  sh.getRange(first, 11, n, 1).setHorizontalAlignment('center').setFontWeight('bold');
  sh.getRange(first, 12, n, 1).setWrap(true);
  sh.getRange(first, 14, n, 4).setHorizontalAlignment('center');
  [170, 190, 105, 105, 105, 95, 105, 105, 105, 95, 150, 520, 18, 130, 130, 120, 140].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.setFrozenRows(6);

  // ---- regression analysis block
  let r = first + n + 1;
  band(r, '  REGRESSION ANALYSIS  -  Dependent variable: QUALITY (a lead is a Quality Lead = 1, otherwise 0)   |   Independent variable: TAT (working hours to the first call)', '#4a148c', '#ffffff', 11, 30);
  sh.getRange(r + 1, 1, 1, 12).setValues([['Statistic', '', 'Value', 'What it means', '', '', '', '', '', '', '', '']]).setBackground('#546e7a').setFontColor('#ffffff').setFontWeight('bold');
  const pt = v => (v * 100).toFixed(3);
  const sg = p => p < 0.0001 ? '< 0.0001' : p.toFixed(4);
  const regRows = !R || !R.ok ? [['Regression', 'not run', (R && R.note) || 'No regression result.']] : [
    ['Model', 'Linear probability, brand fixed effects', 'Quality = brand effect + beta x TAT. Each brand is compared only with itself, so lead-quality differences between brands are kept out of the TAT effect. Robust standard errors.'],
    ['Leads in the regression / brands', inr_(R.n) + ' / ' + R.groups, 'Called, measured leads of the month (MTD) with a first call attempt. Leads never called have no TAT and are not part of the regression.'],
    ['beta: Quality change per extra working hour of TAT', pt(R.beta) + ' pts', R.beta < 0 ? 'Each extra working hour before the first call lowers the chance that a lead becomes a Quality Lead by ' + pt(-R.beta) + ' percentage points.' : 'Quality does not fall as TAT gets longer (the slope is not negative), so slow calls are not shown to cost Quality in this data.'],
    ['Standard error / t-statistic', pt(R.se) + ' pts / ' + R.t.toFixed(2), 'How precisely beta is measured. A t-statistic beyond about 2 (either sign) is significant at 5%.'],
    ['p-value', sg(R.p), R.sig ? 'Significant at ' + (MTM.REG_ALPHA * 100) + '%: the TAT effect on Quality is real and not chance.' : 'Not significant at ' + (MTM.REG_ALPHA * 100) + '%: the data cannot prove an effect of TAT on Quality; no Sales gap is flagged from the regression.'],
    ['95% confidence interval for beta', pt(R.ci[0]) + ' to ' + pt(R.ci[1]) + ' pts', 'The effect of one extra working hour is expected to lie in this range.'],
    ['R-squared (within brand)', (R.r2w * 100).toFixed(2) + '%', 'Share of the lead-to-lead variation in Quality explained by TAT alone. It is small because Quality depends on many other things (the lead itself, the pitch, the product); a small R-squared does not make a significant beta wrong.'],
    ['Cross-check: pooled slope / R-squared', pt(R.betaP) + ' pts / ' + (R.r2P * 100).toFixed(2) + '%', 'The same regression without the brand adjustment (t = ' + R.tP.toFixed(2) + ', p = ' + sg(R.pP) + '). It should point the same way as beta.'],
    ['Average Quality % / average TAT of these leads', (R.meanQ * 100).toFixed(2) + '% / ' + R.meanT.toFixed(2) + ' hrs', 'Quality share and mean TAT of the leads in the regression.']
  ];
  regRows.forEach((x, i) => {
    const rr = r + 2 + i;
    sh.getRange(rr, 1, 1, 12).setValues([[x[0], '', x[1], x[2], '', '', '', '', '', '', '', '']]).setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID).setVerticalAlignment('middle');
    sh.getRange(rr, 1, 1, 2).merge().setFontWeight('bold').setFontColor('#4a148c');
    sh.getRange(rr, 4, 1, 9).merge().setWrap(true).setFontColor('#37474f');
    sh.getRange(rr, 3).setFontWeight('bold').setHorizontalAlignment('center').setWrap(true);
    sh.setRowHeight(rr, 34);
  });
  r = r + 2 + regRows.length + 1;
  if (R && R.ok) {
    band(r, '  QUALITY % BY FIRST-CALL SPEED (called leads, MTD)  -  the same relationship in plain numbers', '#6a1b9a', '#ffffff', 11, 28, 1, 12);
    sh.getRange(r + 1, 1, 1, 4).setValues([['TAT band (working time)', '', 'Called leads', 'Quality %']]).setBackground('#546e7a').setFontColor('#ffffff').setFontWeight('bold');
    R.bands.forEach((bd, i) => {
      sh.getRange(r + 2 + i, 1, 1, 4).setValues([[bd.label, '', bd.n, bd.pct]]).setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
      sh.getRange(r + 2 + i, 1, 1, 2).merge().setFontWeight('bold');
      sh.getRange(r + 2 + i, 3).setNumberFormat('#,##0').setHorizontalAlignment('center');
      sh.getRange(r + 2 + i, 4).setNumberFormat('0.0"%"').setHorizontalAlignment('center').setFontWeight('bold');
    });
    r = r + 2 + R.bands.length + 1;
  }

  // ---- notes and checks
  const T = V.tat.stats, crmPerf = V.crmTot, tq = V.total[li] ? V.total[li].q : 0;
  band(r, '  DATA CHECKS AND NOTES', '#455a64', '#ffffff', 11, 26);
  const checks = [
    ['Number of Quality Leads: this tab vs Leader Performance tab (MTD)', tq, V.quality, Math.abs(tq - V.quality) < 0.5 ? 'OK' : 'CHECK'],
    ['Total Number of Leads: this tab vs Leader Performance tab (MTD, Facebook CRM leads)', V.total[li] ? V.total[li].crm : 0, crmPerf, Math.abs((V.total[li] ? V.total[li].crm : 0) - crmPerf) < 0.5 ? 'OK' : 'CHECK'],
    ['TAT source rows read / created in ' + V.cur.label + ' up to the report date', T.rows, T.inMonth, ''],
    ['Leads counted for TAT (Facebook, not Unassigned, brand shown) vs CRM Facebook leads (Leader Performance)', T.counted, crmPerf,
      Math.abs(T.counted - crmPerf) <= Math.max(25, crmPerf * 0.01) ? 'OK (small gap = leads reassigned or added after the Master was pasted)' : 'CHECK: differs by ' + inr_(T.counted - crmPerf)],
    ['TAT leads not matched to a Leader Performance row (leader or brand differs)', T.notMatched, '', T.notMatched <= Math.max(25, crmPerf * 0.01) ? 'OK' : 'CHECK'],
    ['Leads measured for TAT / left out (outside the TAT window; 0 when every lead is measured)', T.eligible, T.outsideWindow, ''],
    ['Measured leads: called / not called although the clock ran out (a miss) / pending (clock not run yet) / first call before creation', T.called, (T.eligible - T.called) + ' / ' + T.pending + ' / ' + T.beforeCreated, ''],
    ['Regression leads vs called leads (should be equal)', R && R.ok ? R.n : 0, T.called, R && R.ok && R.n === T.called ? 'OK' : 'CHECK'],
    ['Portfolio: leads within ' + TATMIN + ' min  |  average TAT (working hrs)', T.eligible > 0 ? p1_(T.within * 100 / T.eligible) + '%' : '-', T.called > 0 ? p1_(T.sumH / T.called) : '-', '']
  ];
  sh.getRange(r + 1, 1, 1, 6).setValues([['Check', '', 'This tab / TAT sheet', 'Compare with', 'Status', '']]).setBackground('#546e7a').setFontColor('#ffffff').setFontWeight('bold');
  checks.forEach((c, i) => {
    const rr = r + 2 + i;
    sh.getRange(rr, 1, 1, 6).setValues([[c[0], '', c[1], c[2], c[3], '']]).setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
    sh.getRange(rr, 1, 1, 2).merge().setWrap(true);
    sh.getRange(rr, 3, 1, 2).setNumberFormat('#,##0').setHorizontalAlignment('center');
    sh.getRange(rr, 5, 1, 2).merge().setFontWeight('bold').setFontColor(String(c[3]).indexOf('OK') === 0 ? '#1b5e20' : (String(c[3]).indexOf('CHECK') === 0 ? '#b71c1c' : '#546e7a'));
    sh.setRowHeight(rr, 30);
  });
  const nr = r + 2 + checks.length + 1;
  sh.getRange(nr, 1).setValue('Notes: ALL figures are MTD. Total Number of Leads, Quality Leads and Quality % are the Master CRM_Dump leads of the Leader Performance tab. CPL is the brand CPL from the Master (MTD Brand wise, column D); brand and grand totals use the Meta-lead-weighted average. ' +
    'The regression uses the lead Status in the TAT Source Sheet (a little fresher than the Master paste). It shows an association between slow first calls and lower Quality; it does not by itself prove that faster calls would raise Quality by exactly that amount. ' +
    'Months are saved on every refresh; the month-to-month view is on the MTM-Trends Dashboard.')
    .setFontStyle('italic').setFontColor('#78909c');
}

/* ------------------------------ tab: MTM-Trends Dashboard ------------------------------ */

function mtmWriteDashboard_(out, ctx, set, V) {
  const NCOL = 16, SOLID = SpreadsheetApp.BorderStyle.SOLID;
  const li = V.lastIdx, TATMIN = Math.round(set.tatTarget * 60), R = V.reg;
  const sh = out.getSheetByName(MTM.DASH_TAB) || out.insertSheet(MTM.DASH_TAB);
  sh.getCharts().forEach(c => sh.removeChart(c));
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart();
  sh.clear();
  if (sh.getMaxColumns() < NCOL) sh.insertColumnsAfter(sh.getMaxColumns(), NCOL - sh.getMaxColumns());
  if (sh.getMaxRows() < 450) sh.insertRowsAfter(sh.getMaxRows(), 450 - sh.getMaxRows());
  sh.setRowHeights(1, sh.getMaxRows(), 21);
  sh.setHiddenGridlines(true);
  sh.setTabColor('#4a148c');
  sh.setColumnWidths(1, NCOL, 110);
  sh.getRange(1, 1, 450, NCOL).setFontFamily('Roboto').setFontSize(10).setVerticalAlignment('middle').setBackground('#ffffff');
  const band = (row, text, bg, fg, size, height) => {
    sh.getRange(row, 1, 1, NCOL).merge().setValue(text).setBackground(bg).setFontColor(fg).setFontWeight('bold').setFontSize(size)
      .setHorizontalAlignment('left').setVerticalAlignment('middle');
    sh.setRowHeight(row, height);
  };
  const T = V.total[li] || mtmMetrics_([]);
  const gapT = V.lines[V.lines.length - 1].gap || { owner: '-', text: '', loss: 0, noCall: 0, tatLoss: 0, pot: '', lq: 0 };

  band(1, '  MTM-TRENDS DASHBOARD  |  BRAND-WISE: SALES vs PERFORMANCE MARKETING (REGRESSION: QUALITY ~ TAT)', '#4a148c', '#ffffff', 20, 48);
  band(2, '  MTD: ' + V.cur.label + ' (' + V.cur.range + ')   |   Report date: ' + ctx.fmt(ctx.reportDate, 'dd-MMM-yyyy') + '   |   Months shown: ' + V.months.map(m => m.label).join(', ') +
          '   |   Refreshed: ' + ctx.fmt(new Date(), 'dd-MMM-yyyy HH:mm') + '   |   Facebook leads only', '#6a1b9a', '#f3e5f5', 10, 26);
  sh.setRowHeight(3, 10);

  // ---- tiles
  band(4, '  THE BIG PICTURE  -  MTD (month till date)  -  ' + V.cur.label + ', 1st to ' + ctx.fmt(ctx.reportDate, 'd MMM'), '#ede7f6', '#4a148c', 12, 28);
  const cplGood = T.cpl !== '' && T.tcpl !== '' && T.cpl <= T.tcpl + 0.5;
  const regOk = R && R.ok;
  const tiles = [
    { l: 'TOTAL NUMBER OF LEADS', v: T.crm, f: '#,##0', s: 'Facebook CRM leads, MTD', bg: '#2e7d32', c: '#1b5e20' },
    { l: 'QUALITY LEADS', v: T.q, f: '#,##0', s: 'Quality % = Quality x 100 / leads', bg: '#0097a7', c: '#006064' },
    { l: 'QUALITY LEADS %', v: T.qp, f: '0.0"%"', s: gapT.pot !== '' ? 'At target TAT: ' + p1_(gapT.pot) + '%' : '-', bg: '#26a69a', c: '#00695c' },
    { l: 'CPL (Rs)', v: T.cpl, f: '#,##0.00', s: T.tcpl !== '' ? 'Target CPL: Rs ' + inr_(T.tcpl) : 'Master MTD Brand wise, col D', bg: '#ef6c00', c: T.cpl === '' ? '#37474f' : (cplGood ? '#1b5e20' : '#b71c1c') },
    { l: 'AVG TAT (WORKING HRS)', v: T.tat, f: '0.0', s: 'Working hrs ' + mtmHm_(set.workStart) + '-' + mtmHm_(set.workEnd) + ' IST', bg: '#6a1b9a', c: T.tat === '' ? '#37474f' : (T.tat <= set.tatTarget ? '#1b5e20' : '#b71c1c') },
    { l: 'FIRST CALL WITHIN ' + TATMIN + ' MIN', v: T.tp, f: '0.0"%"', s: 'Target: ' + Math.round(set.good * 100) + '% or more', bg: '#8e24aa', c: T.tp === '' ? '#37474f' : (T.tp >= set.good * 100 ? '#1b5e20' : (T.tp >= set.poor * 100 ? '#e65100' : '#b71c1c')) },
    { l: 'EFFECT OF +1 HR TAT ON QUALITY', v: regOk ? R.beta * 100 : '', f: '+0.000" pts";-0.000" pts"', s: regOk ? (R.sig ? 'Significant (p ' + (R.p < 0.0001 ? '< 0.0001' : '= ' + R.p.toFixed(4)) + ')' : 'Not significant (p = ' + R.p.toFixed(3) + ')') : 'Regression not run',
      bg: '#5e35b1', c: !regOk ? '#37474f' : (R.sig && R.negative ? '#b71c1c' : '#546e7a') },
    { l: 'WHO OWNS THE GAP?', v: gapT.owner, f: '@', s: 'Whole portfolio, see below', bg: '#b71c1c', c: gapT.owner === 'On track' ? '#1b5e20' : '#b71c1c' }
  ];
  tiles.forEach((k, i) => {
    const c = 1 + i * 2;
    sh.getRange(5, c, 1, 2).merge().setValue(k.l).setBackground(k.bg).setFontColor('#ffffff').setFontWeight('bold').setFontSize(9).setHorizontalAlignment('center');
    sh.getRange(6, c, 1, 2).merge().setValue(k.v === '' ? '-' : k.v).setNumberFormat(k.f).setBackground('#fafafa')
      .setFontSize(k.f === '@' ? 14 : 22).setFontWeight('bold').setFontColor(k.c).setHorizontalAlignment('center');
    sh.getRange(7, c, 1, 2).merge().setValue(k.s).setBackground('#fafafa').setFontSize(9).setFontColor('#546e7a').setHorizontalAlignment('center');
    sh.getRange(5, c, 3, 2).setBorder(true, true, true, true, false, false, '#cfd8dc', SOLID);
  });
  sh.setRowHeight(5, 24); sh.setRowHeight(6, 46); sh.setRowHeight(7, 24); sh.setRowHeight(8, 10);

  // ---- scorecard
  band(9, '  WHERE IS THE GAP?  PERFORMANCE MARKETING vs SALES  (regression-based)', '#fff3e0', '#e65100', 12, 28);
  const hdr = ['Side', '', 'What is measured', '', '', 'Actual', 'Target / benchmark', 'Gap', 'Verdict', '', '', '', '', '', '', ''];
  sh.getRange(10, 1, 1, NCOL).setValues([hdr]).setBackground('#37474f').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center');
  const metaAch = V.target > 0 ? V.metaTot * 100 / V.target : '';
  const wc = V.brandRows.filter(b => b.m[li] && b.m[li].cpl !== '' && b.m[li].tcpl !== '');
  const brandOver = wc.filter(b => b.m[li].cpl > b.m[li].tcpl + 0.5);
  const judgedB = V.brandRows.filter(b => b.gap && b.gap.owner !== 'Too few leads');
  const salesB = judgedB.filter(b => b.gap.owner === 'Sales' || b.gap.owner === 'Both');
  const lqB = judgedB.filter(b => b.gap.lq >= MTM.GAP_MIN_PTS);
  const verdict = (ok, goodTxt, badTxt) => ok === null ? 'Not enough data' : (ok ? goodTxt : badTxt);
  const score = [
    ['PERFORMANCE MARKETING', 'Meta lead achievement % (Meta leads / Lead Target)', metaAch, 100, metaAch === '' ? '' : metaAch - 100, '0.0"%"', verdict(metaAch === '' ? null : metaAch >= 100, 'Target met', 'Below target by ' + (metaAch === '' ? '' : p1_(100 - metaAch)) + ' pts')],
    ['PERFORMANCE MARKETING', 'CPL (Rs) vs Target CPL (weighted by Meta leads)', T.cpl, T.tcpl, T.cpl === '' || T.tcpl === '' ? '' : T.cpl - T.tcpl, '#,##0.00', verdict(T.cpl === '' || T.tcpl === '' ? null : T.cpl <= T.tcpl + 0.5, 'CPL within target', 'CPL above target')],
    ['PERFORMANCE MARKETING', 'Brands with CPL above target', brandOver.length, 0, brandOver.length, '0', wc.length ? brandOver.length + ' of ' + wc.length + ' brands above target' : 'Not enough data'],
    ['PERFORMANCE MARKETING', 'Brands whose leads are weaker than the portfolio at equal call speed', lqB.length, 0, lqB.length, '0', judgedB.length ? lqB.length + ' of ' + judgedB.length + ' brands (lead-quality gap of ' + p1_(MTM.GAP_MIN_PTS) + ' pts or more)' : 'Not enough data'],
    ['SALES', 'First calls within ' + TATMIN + ' min %', T.tp, set.good * 100, T.tp === '' ? '' : T.tp - set.good * 100, '0.0"%"', verdict(T.tp === '' ? null : T.tp >= set.good * 100, 'Target met', 'Far below target (poor below ' + Math.round(set.poor * 100) + '%)')],
    ['SALES', 'Average TAT (working hours) vs target', T.tat, set.tatTarget, T.tat === '' ? '' : T.tat - set.tatTarget, '0.0', verdict(T.tat === '' ? null : T.tat <= set.tatTarget, 'Within target', 'Slower than target')],
    ['SALES', 'Quality points lost to leads never called + slow first calls', gapT.loss, 0, gapT.loss, '0.0" pts"', gapT.pot !== '' ? 'Quality ' + p1_(T.qp) + '% could be ' + p1_(gapT.pot) + '%: ' + p1_(gapT.noCall) + ' pts never called, ' + p1_(gapT.tatLoss) + ' pts slow TAT' + (regOk && !R.sig ? ' (TAT effect not significant)' : '') : 'Not enough data'],
    ['SALES', 'Brands where Sales costs Quality (Sales gap)', salesB.length, 0, salesB.length, '0', judgedB.length ? salesB.length + ' of ' + judgedB.length + ' brands (loss of ' + p1_(MTM.GAP_MIN_PTS) + ' pts or more)' : 'Not enough data']
  ];
  score.forEach((s, i) => {
    const r = 11 + i;
    sh.getRange(r, 1, 1, NCOL).setValues([[s[0], '', s[1], '', '', s[2], s[3], s[4], s[6], '', '', '', '', '', '', '']]).setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
    sh.getRange(r, 1, 1, 2).merge().setFontWeight('bold').setFontColor(s[0].indexOf('SALES') === 0 ? '#b71c1c' : '#e65100');
    sh.getRange(r, 3, 1, 3).merge();
    sh.getRange(r, 6, 1, 3).setNumberFormat(s[5]).setHorizontalAlignment('center').setFontWeight('bold');
    sh.getRange(r, 9, 1, 8).merge().setFontColor('#37474f');
    sh.setRowHeight(r, 26);
  });
  sh.setRowHeight(11 + score.length, 10);

  // ---- insights
  const ins = mtmInsights_(V, set, TATMIN, brandOver, salesB, lqB);
  const INS_TOP = 11 + score.length + 1;
  band(INS_TOP, '  KEY INSIGHTS AT A GLANCE', '#fff8e1', '#e65100', 12, 28);
  const INS_ROWS = 8;
  ins.slice(0, INS_ROWS).forEach((it, i) => {
    sh.getRange(INS_TOP + 1 + i, 1, 1, NCOL).merge().setValue('  ' + it.t).setFontColor(it.c).setWrap(true).setHorizontalAlignment('left')
      .setBackground(i % 2 ? '#ffffff' : '#fafafa');
    sh.setRowHeight(INS_TOP + 1 + i, 32);
  });
  const CH_TOP = INS_TOP + INS_ROWS + 2;
  sh.setRowHeight(CH_TOP - 1, 10);
  band(CH_TOP, '  CHARTS', '#e8eaf6', '#283593', 12, 28);
  const CH1 = CH_TOP + 1, CH2 = CH1 + 19, CH3 = CH2 + 19, CH4 = CH3 + 19;
  const hasTrend = V.months.length >= 2;
  const TABLES_TOP = (hasTrend ? CH4 + 19 : CH3 + 19) + 1;

  // ---- tables (the charts read these)
  const tbl = (startRow, title, bg, hdrCells, dataRows, fmts) => {
    band(startRow, '  ' + title, bg, '#ffffff', 12, 30);
    const h = startRow + 1;
    sh.getRange(h, 1, 1, hdrCells.length).setValues([hdrCells]).setBackground('#37474f').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center').setWrap(true);
    sh.getRange(h, 1).setHorizontalAlignment('left');
    sh.setRowHeight(h, 40);
    const n = dataRows.length;
    if (n) {
      sh.getRange(h + 1, 1, n, hdrCells.length).setValues(dataRows).setBorder(true, true, true, true, true, true, '#cfd8dc', SOLID);
      fmts.forEach((f, j) => { if (f) sh.getRange(h + 1, j + 1, n, 1).setNumberFormat(f); });
      sh.getRange(h + 1, 1, n, 1).setFontWeight('bold').setFontColor('#4a148c');
      sh.getRange(h + 1, 2, n, hdrCells.length - 1).setHorizontalAlignment('center');
    }
    return { hdrRow: h, n: n, next: h + n + 2 };
  };
  const r2 = v => v === '' || v === undefined ? '' : Math.round(v * 100) / 100;
  const gapSize = b => (b.gap ? b.gap.loss + b.gap.lq : 0);
  const brandSorted = V.brandRows.filter(b => b.m[li] && b.m[li].crm > 0).sort((a, b) => gapSize(b) - gapSize(a) || a.name.localeCompare(b.name));
  const t1 = tbl(TABLES_TOP, 'BRAND VIEW  -  MTD ' + V.cur.label + '  (biggest gap at the top)', '#1565c0',
    ['Brand', 'Total Number of Leads', 'Quality Leads', 'Quality Leads %', 'CPL (Rs)', 'Target CPL (Rs)', 'TAT (avg working hrs)', 'TAT within ' + TATMIN + ' min %', 'Quality lost: leads never called (pts)', 'Quality lost: slow TAT (pts)', 'Lead-quality gap (pts)', 'Quality at target TAT (%)', 'Gap Owner'],
    brandSorted.map(b => { const m = b.m[li]; return [b.name, m.crm, m.q, m.qp, r2(m.cpl), r2(m.tcpl), r2(m.tat), m.tp, r2(b.gap.noCall), r2(b.gap.tatLoss), r2(b.gap.lq), r2(b.gap.pot), b.gap.owner]; }),
    [null, '#,##0', '#,##0', '0.0"%"', '#,##0.00', '#,##0.00', '0.0', '0.0"%"', '0.00', '0.00', '0.00', '0.0"%"', null]);
  const leaderSorted = V.leaderRows.filter(l => l.m[li] && l.m[li].crm > 0).sort((a, b) => gapSize(b) - gapSize(a) || a.name.localeCompare(b.name));
  const t2 = tbl(t1.next, 'SALES LEADER VIEW  -  MTD ' + V.cur.label + '  (biggest gap at the top)', '#00838f',
    ['Sales Leader', 'Total Number of Leads', 'Quality Leads', 'Quality Leads %', 'CPL (Rs)', 'TAT (avg working hrs)', 'TAT within ' + TATMIN + ' min %', 'Quality lost: leads never called (pts)', 'Quality lost: slow TAT (pts)', 'Quality at target TAT (%)', 'Gap Owner'],
    leaderSorted.map(l => { const m = l.m[li]; return [l.name, m.crm, m.q, m.qp, r2(m.cpl), r2(m.tat), m.tp, r2(l.gap.noCall), r2(l.gap.tatLoss), r2(l.gap.pot), l.gap.owner]; }),
    [null, '#,##0', '#,##0', '0.0"%"', '#,##0.00', '0.0', '0.0"%"', '0.00', '0.00', '0.0"%"', null]);
  const bandRows = regOk ? R.bands.map(b => [b.label, b.n, b.q, b.pct]) : [];
  const t3 = tbl(t2.next, 'REGRESSION EVIDENCE  -  Quality % by first-call TAT band (called leads, MTD)', '#5e35b1',
    ['TAT band (working time)', 'Called leads', 'Quality leads', 'Quality %'], bandRows, [null, '#,##0', '#,##0', '0.0"%"']);
  const regSummary = regOk ? [
    ['Leads / brands in the regression', inr_(R.n) + ' / ' + R.groups],
    ['beta: Quality change per extra working hour', (R.beta * 100).toFixed(3) + ' pts'],
    ['Standard error (robust) / t', (R.se * 100).toFixed(3) + ' pts / ' + R.t.toFixed(2)],
    ['p-value (significant if below ' + MTM.REG_ALPHA + ')', R.p < 0.0001 ? '< 0.0001' : R.p.toFixed(4)],
    ['95% confidence interval', (R.ci[0] * 100).toFixed(3) + ' to ' + (R.ci[1] * 100).toFixed(3) + ' pts'],
    ['R-squared (within brand)', (R.r2w * 100).toFixed(2) + '%'],
    ['Pooled slope (no brand adjustment)', (R.betaP * 100).toFixed(3) + ' pts (p ' + (R.pP < 0.0001 ? '< 0.0001' : '= ' + R.pP.toFixed(4)) + ')']
  ] : [['Regression', (R && R.note) || 'not run']];
  const t4 = tbl(t3.next, 'REGRESSION SUMMARY  -  Dependent variable: Quality (1/0)  |  Independent variable: TAT (working hours)', '#4a148c',
    ['Statistic', 'Value'], regSummary, [null, null]);
  sh.getRange(t4.hdrRow + 1, 2, t4.n, 1).setHorizontalAlignment('left');
  const mm = V.months.map((m, i) => { const x = V.total[i] || mtmMetrics_([]); return [m.label + (m.range ? ' (' + m.range + ')' : ''), x.crm, x.q, x.qp, r2(x.cpl), r2(x.tat), x.tp, m.reg ? r2(m.reg.beta * 100) : '']; });
  const t5 = tbl(t4.next, 'MONTH-TO-MONTH (MTD)  -  whole portfolio', '#6a1b9a',
    ['Month (MTD)', 'Total Number of Leads', 'Quality Leads', 'Quality Leads %', 'CPL (Rs)', 'TAT (avg working hrs)', 'TAT within ' + TATMIN + ' min %', 'TAT effect on Quality (pts per hour)'], mm,
    [null, '#,##0', '#,##0', '0.0"%"', '#,##0.00', '0.0', '0.0"%"', '0.000']);
  sh.getRange(t5.next - 1 + 1, 1).setValue('Each refresh saves the month. When the Master starts a new month, it is added here and the trend lines appear.')
    .setFontStyle('italic').setFontColor('#78909c');

  // ---- Gap Owner colours
  const ownerColor = o => ({ 'Sales': ['#ffcdd2', '#b71c1c'], 'Performance Marketing': ['#ffe0b2', '#e65100'], 'Both': ['#ef9a9a', '#7f0000'],
                             'On track': ['#c8e6c9', '#1b5e20'], 'Too few leads': ['#eceff1', '#546e7a'] }[o] || ['#ffffff', '#263238']);
  [[t1, brandSorted, 13], [t2, leaderSorted, 11]].forEach(x => {
    if (!x[0].n) return;
    const g = x[1].map(e => (e.gap ? e.gap.owner : ''));
    sh.getRange(x[0].hdrRow + 1, x[2], x[0].n, 1).setBackgrounds(g.map(o => [ownerColor(o)[0]])).setFontColors(g.map(o => [ownerColor(o)[1]])).setFontWeight('bold');
  });

  // ---- charts
  const addChart = (type, title, ranges, row, col, colors, extra) => {
    let b = sh.newChart().setChartType(type);
    ranges.forEach(rg => { b = b.addRange(rg); });
    b = b.setNumHeaders(1).setPosition(row, col, 0, 0).setOption('title', title).setOption('width', 876).setOption('height', 380)
         .setOption('legend', { position: 'top' }).setOption('colors', colors).setOption('titleTextStyle', { fontSize: 14, bold: true });
    if (extra) Object.keys(extra).forEach(k => { b = b.setOption(k, extra[k]); });
    sh.insertChart(b.build());
  };
  const col = (t, c) => sh.getRange(t.hdrRow, c, t.n + 1, 1);
  if (t3.n > 0) addChart(Charts.ChartType.COLUMN, 'Regression evidence: Quality % falls as the first call gets slower', [col(t3, 1), col(t3, 4)], CH1, 1, ['#5e35b1'], { legend: { position: 'none' } });
  if (t1.n > 0) {
    addChart(Charts.ChartType.COLUMN, 'Brand gap in Quality pts: Sales (never called, slow TAT) vs Performance Marketing (lead quality)', [col(t1, 1), col(t1, 9), col(t1, 10), col(t1, 11)], CH1, 9, ['#c62828', '#ef5350', '#fb8c00'], { isStacked: true });
    addChart(Charts.ChartType.BAR, 'Brand: first calls within ' + TATMIN + ' min %', [col(t1, 1), col(t1, 8)], CH2, 1, ['#8e24aa'], { reverseCategories: true, legend: { position: 'none' } });
    addChart(Charts.ChartType.COLUMN, 'Brand: CPL vs Target CPL (Rs)', [col(t1, 1), col(t1, 5), col(t1, 6)], CH2, 9, ['#ef6c00', '#bdbdbd']);
    addChart(Charts.ChartType.COLUMN, 'Brand: Quality % today vs Quality % if first calls met the target', [col(t1, 1), col(t1, 4), col(t1, 12)], CH3, 1, ['#26a69a', '#80cbc4']);
  }
  if (t2.n > 0) addChart(Charts.ChartType.BAR, 'Sales Leader: Quality points lost (never called + slow TAT)', [col(t2, 1), col(t2, 8), col(t2, 9)], CH3, 9, ['#c62828', '#ef5350'], { reverseCategories: true, isStacked: true });
  if (hasTrend) {
    addChart(Charts.ChartType.LINE, 'Month-to-month: Quality Leads % and first calls within ' + TATMIN + ' min %', [col(t5, 1), col(t5, 4), col(t5, 7)], CH4, 1, ['#26a69a', '#8e24aa'], { curveType: 'function' });
    addChart(Charts.ChartType.LINE, 'Month-to-month: CPL (Rs) and average TAT (hrs)', [col(t5, 1), col(t5, 5), col(t5, 6)], CH4, 9, ['#ef6c00', '#6a1b9a'], { curveType: 'function' });
  } else {
    sh.getRange(CH4, 1, 1, NCOL).merge().setValue('  Month-to-month trend lines appear here automatically from the second month (only ' + V.cur.label + ' is available today).')
      .setFontStyle('italic').setFontColor('#78909c').setBackground('#fafafa');
  }
}

/** Plain-language insights, most important first. Colour: red problem, orange watch, green good, blue info. */
function mtmInsights_(V, set, TATMIN, brandOver, salesB, lqB) {
  const li = V.lastIdx, T = V.total[li], R = V.reg;
  const out = [];
  if (!T) return [{ t: 'No data for the latest month.', c: '#546e7a' }];
  const g = V.lines[V.lines.length - 1].gap;
  const regOk = R && R.ok;
  const topN = (arr, f, k) => arr.slice().sort((a, b) => f(b) - f(a)).slice(0, k);
  // 1. verdict
  const cplOver = T.cpl !== '' && T.tcpl !== '' && T.cpl > T.tcpl + 0.5;
  if (g.loss >= MTM.GAP_MIN_PTS && g.pot !== '') {
    out.push({ c: '#b71c1c', t: (cplOver ? 'The gap is on BOTH sides, led by SALES. ' : 'The gap is on the SALES side. ') + 'Leads that are never called (' + p1_(g.noCall) + ' Quality pts) and slow first calls (average TAT ' + p1_(T.tat) + ' working hrs against a ' + p1_(set.tatTarget) + ' hr target, ' + p1_(g.tatLoss) +
      ' pts) cost about ' + p1_(g.loss) + ' Quality points: Quality is ' + p1_(T.qp) + '% and would be about ' + p1_(g.pot) + '% if every lead were called within the target. ' + (cplOver ? 'CPL is Rs ' + inr_(T.cpl) + ' against Rs ' + inr_(T.tcpl) + '.' : 'CPL (Rs ' + inr_(T.cpl) + ') is within the Rs ' + inr_(T.tcpl) + ' target, so the leads are bought at the right price.') });
  } else if (cplOver) {
    out.push({ c: '#e65100', t: 'The gap is on the PERFORMANCE MARKETING side: CPL is Rs ' + inr_(T.cpl) + ' against a target of Rs ' + inr_(T.tcpl) + (regOk && R.sig ? '' : '; the regression could not show a significant TAT effect on Quality.') });
  } else {
    out.push({ c: '#1b5e20', t: 'No big portfolio-level gap: CPL is within target and slow TAT costs less than ' + p1_(MTM.GAP_MIN_PTS) + ' Quality point.' });
  }
  // 2. regression result
  if (regOk) {
    out.push({ c: '#5e35b1', t: 'Regression (Quality on TAT, ' + inr_(R.n) + ' called leads, brand-adjusted): each extra working hour before the first call changes the chance of a Quality Lead by ' + (R.beta * 100).toFixed(3) + ' points (p ' +
      (R.p < 0.0001 ? '< 0.0001' : '= ' + R.p.toFixed(4)) + ', 95% range ' + (R.ci[0] * 100).toFixed(3) + ' to ' + (R.ci[1] * 100).toFixed(3) + '). ' + (R.sig ? 'The effect is statistically significant.' : 'The effect is not statistically significant.') });
    const b0 = R.bands[0], bl = R.bands[R.bands.length - 1];
    if (b0.n > 0 && bl.n > 0) out.push({ c: '#6a1b9a', t: 'In plain numbers: leads called within ' + TATMIN + ' minutes become Quality Leads ' + p1_(b0.pct) + '% of the time (' + inr_(b0.n) + ' leads); leads first called after more than 16 working hours only ' + p1_(bl.pct) + '% of the time (' + inr_(bl.n) + ' leads).' });
  } else {
    out.push({ c: '#546e7a', t: 'The regression could not be run: ' + ((R && R.note) || 'no result') });
  }
  // 3. sales brands
  const sb = topN(V.brandRows.filter(b => b.gap && b.gap.owner !== 'Too few leads'), b => b.gap.loss, 3).filter(b => b.gap.loss >= MTM.GAP_MIN_PTS);
  if (sb.length) out.push({ c: '#b71c1c', t: 'Largest Sales gap (Quality points lost to leads never called and slow TAT): ' + sb.map(b => b.name + ' ' + p1_(b.gap.loss) + ' pts (never called ' + p1_(b.gap.noCall) + ', slow TAT ' + p1_(b.gap.tatLoss) + '; avg TAT ' + p1_(b.m[li].tat) + ' hrs)').join(', ') + '. ' + salesB.length + ' brand(s) lose at least ' + p1_(MTM.GAP_MIN_PTS) + ' pt.' });
  // 4. marketing: lead quality
  const lb = topN(lqB, b => b.gap.lq, 3);
  if (lb.length) out.push({ c: '#e65100', t: 'Weakest leads at equal call speed and coverage (Performance Marketing): ' + lb.map(b => b.name + ' ' + p1_(b.gap.lq) + ' pts below the portfolio').join(', ') + '.' });
  // 5. CPL
  if (brandOver.length) {
    const top = topN(brandOver, b => b.m[li].cpl - b.m[li].tcpl, 3).map(b => b.name + ' (Rs ' + inr_(b.m[li].cpl) + ' vs Rs ' + inr_(b.m[li].tcpl) + ')').join(', ');
    out.push({ c: '#e65100', t: 'Brands with CPL above target: ' + top + (brandOver.length > 3 ? ' and ' + (brandOver.length - 3) + ' more.' : '.') });
  }
  // 6. leaders
  const lr = V.leaderRows.filter(l => l.gap && l.gap.owner !== 'Too few leads' && l.m[li].elig >= MTM.MIN_LEADS && l.m[li].tp !== '');
  if (lr.length > 1) {
    const w = lr.slice().sort((a, b) => a.m[li].tp - b.m[li].tp)[0], bst = lr.slice().sort((a, b) => b.m[li].tp - a.m[li].tp)[0];
    out.push({ c: '#00695c', t: 'First calls within ' + TATMIN + ' min by Sales Leader: lowest ' + w.name + ' (' + p1_(w.m[li].tp) + '%, average TAT ' + p1_(w.m[li].tat) + ' hrs), highest ' + bst.name + ' (' + p1_(bst.m[li].tp) + '%, average TAT ' + p1_(bst.m[li].tat) + ' hrs).' });
  }
  // 7. data note
  const st = V.tat.stats;
  out.push({ c: '#1565c0', t: 'Data note: all figures are MTD. TAT counts only working time (' + mtmHm_(set.workStart) + '-' + mtmHm_(set.workEnd) + ' IST, no Sundays): ' + mtmWinTxt_(set) + '. ' + inr_(st.eligible) + ' of ' + inr_(st.counted) +
    ' leads are measured; ' + inr_(st.pending) + ' not-yet-called leads are pending. The regression shows an association between slow first calls and lower Quality; it is strong evidence but does not by itself prove the exact gain from faster calls.' });
  return out;
}

/* ------------------------------ tab order ------------------------------ */

/** Puts the two MTM tabs right after the Leader Performance tabs; does not touch those tabs. */
function mtmOrderTabs_(out) {
  const a = out.getSheetByName(MTM.TAB), b = out.getSheetByName(MTM.DASH_TAB);
  const base = [CFG.OUT_TAB, CFG.FTD_TAB, CFG.DASH_TAB, CFG.BRAND_TAB, CFG.LF_TAB].filter(n => out.getSheetByName(n)).length;
  if (a) { out.setActiveSheet(a); out.moveActiveSheet(base + 1); }
  if (b) { out.setActiveSheet(b); out.moveActiveSheet(base + 2); }
  if (b) out.setActiveSheet(b);
}
