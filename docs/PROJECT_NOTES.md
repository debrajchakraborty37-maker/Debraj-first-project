# Project notes (for Arjun): Sales and marketing performance reporting

Read this first when a task touches the Google Sheets reporting. This repository is public, so these notes hold **no sheet IDs, e-mail addresses, names of people or business numbers**. Real IDs live in the user's own Apps Script editors.

## Working agreements with the user (Debraj)
- When the user asks for "the modified and complete code", send the **whole file in one code block**, then the paste-and-run steps and an honest test summary.
- Do not save deliverables to Google Drive. Share them in the chat.
- Never commit or push unless asked. This repo is public: placeholders (`PASTE_...`) instead of IDs and e-mail addresses, no lead data, no people's names.
- Apps Script cannot run in the cloud container. Test the logic with a Node mock (feed it exported sheet data) and say clearly what was and was not run live.
- Numbers use Indian digit grouping and rupee amounts. Keep every number exactly as computed.
- Plain, simple English. Short answer first, then the evidence.

## Sheet 1: SALES LEADER_BRAND_PERFORMANCE (`apps-script/sales-leader-brand-performance/Code.gs`)
Menu **Performance**: Refresh data, Refresh Brand Performance, Refresh MTM-Trends, **Send Email**.
- Tabs: **Leader Performance** (MTD; was called "Performance", renamed automatically on refresh), **FTD Performance**, **Master Dashboard**, **Brand Performance** (same rows, Brand first), **MTM-Trends** and **MTM-Trends Dashboard**.
- Sources: Master PM Report (Settings, Maps, Prep_Req, Prep_Leads, CRM_Dump, MTD/FTD Brand and Leader wise, Manual_Spend) and EBG Ad Accounts (This Month, Yesterday). The header comment of `Code.gs` lists every column used.
- Definitions: **CRM leads = Facebook-source leads only** (the Master brand tab counts all sources, so the two differ on purpose). Quality leads = status in `QUALITY_STATUSES`. Budget (MTD) = monthly budget x MTD days / 30. Meta leads and spend per sales leader are the brand total split by requested leads per day (Meta does not record the leader), so **leader-level spend is an allocation, not a leader decision**.
- A brand with Meta spend but **no requirement this month** is split across its rows by CRM lead share (then equally), so its spend is never dropped. A tie-out check ("Meta spend and leads of every brand are in the table") turns red if any brand's EBG spend still cannot be placed.
- Brand rules: the two Daewoo brands (Aryan and ShootOrder) are never merged. One Meta ad account is shared by two brands and is split with the Master's Manual_Spend entry.
- `REMOVE_TABS` deletes an old tab on refresh only if its cell A1 reads "Sales Leader Name" (used for the leftover old copy `Sheet2`).
- Lead Frequency (column M of Leader, FTD and Brand Performance): leads of the row that were also generated for another brand. Taken from the TAT Source Sheet > Source Data: a lead = the phone number (last 10 digits) in `Unique lead ID` (part before the `_`; a second column `Unique Lead ID` is also read). Brands of a lead = distinct report brands of that phone in the whole tab; counted per Leader x Brand x Lead Source for MTD / FTD, capped at the row's CRM leads. The CRM_Dump has no lead phone/email. No e-mail column exists, so only phone is matched; rows with no usable id (about 14% on 4 Dec: mostly WhatsApp) are not counted. The TAT sheet must be refreshed to the report date for the numbers to be current. The check blocks moved from column N to O.
- Red alerts on Leader Performance: CRM leads bold red when below the Lead Target; Meta Spent bold red when above the Budget.

### Send Email report (design decisions)
- Subject carries the headline (month-end projection and the gap). Body: Dear Team, headline box, **Actions needed** (action, owner, by when), brand table, sales-leader table (leads only), top 5 leader x brand lead gaps, lead-definition line, Best Regards, CRM Team. No "Greetings!!".
- Projection = MTD CRM leads / days elapsed x days in the month. Full-month target = MTD target scaled the same way. **Early in the month (first week) this is a rough extrapolation**; options discussed: hide it for the first 7 days, label it "early estimate", or use a trailing 7-day rate (not decided).
- Brand cases: **Pause** (over MTD budget and target already met), **Cost efficiency** (over budget and short on leads), **Fix conversion, tracking, creative** (short on leads, under budget), **Budget can close the gap** (only when cost per CRM lead is within target and the budget left buys the missing leads).
- **CPL = Meta spend / Meta leads** (same as the Master). **Cost per CRM lead = Meta spend / CRM Facebook leads.** Target CPL = monthly budget / monthly lead target. If 25% or more of Meta leads (`EMAIL_SYNC_GAP`) never reach the CRM as Facebook leads, the action is "fix tracking and sync" (owner: CRM team plus the sales leaders), not "spend more".
- Defaults in `CFG`: owner of spend actions `OWNER_SPEND`, tracking owner `OWNER_CRM`, due dates `DUE_PAUSE_DAYS` (today) and `DUE_FIX_DAYS` (3 days). Recipients in `EMAIL_TO` (one address for now; more can be added with commas).
- A brand with CRM leads but **no Meta spend or leads linked** (ad account missing in the Master Maps) is labelled "Ad account not linked" and owned by the CRM team (check the mapping), not "fix creative".
- Sent from the Google account that clicks the button; first click asks to allow sending e-mail.

## Sheet 2: Sales Leader Performance tracker (code NOT stored here)
- One tab per sales leader. Google Sheets cannot hide tabs per person, so each leader also has a **separate private file** with protected tabs and no re-sharing.
- Columns per tab: Brand Name, Lead Source, Lead Target MTD, Lead Achieved META (MTD), Lead Achieved CRM (MTD), Budget (MTD), META Spent (MTD), Total Lead Target (from the monthly Lead Requirement sheet), Total Leads in CRM (MTD, every lead source).
- Each leader file has a **Performance > Refresh data** menu that calls a deployed web app of the tracker, so leaders never need access to the master data. An Index tab holds data checks against the Master.
- The tracker and leader-file scripts were only kept on a machine that is gone. To change them, ask the user to paste the current scripts from their Apps Script editors.

## Sheet 3: Google Sheets sales dashboard (`apps-script/google-sheets-sales-dashboard/Code.gs`)
- Rebuild of the Excel "Sales Insights Dashboard" (Excel version used dynamic arrays, a pivot and slicers). Flow: **Daily Data** (copied from the sales data sheet) > **Dash Pivot** (Brand > Location > Date) > **Dash Engine** (formulas) > **Dashboard** (tiles, 4 charts, slicers for Brand, Location, Month, plus Date and Metric dropdowns).
- Data copy matches source columns **by name in any order**, finds the right tab automatically, skips blank and total rows, converts text dates and text numbers. Optional hourly auto-sync.
- Definitions: Online (net) = Zomato Online + Swiggy Online + Ownly. Offline (net) = Net Sales - Online (incl. dine-in). APC = Net / Bills. WTD starts Monday, MTD from the 1st, both up to the picked date.
- Known differences from Excel: Google slicers are dropdown lists; the Location slicer does not narrow itself to the selected brand; chart titles are cells above the charts.
- Data-quality quirks seen in the Excel source: a few cells with a date or a number typed as text. Excel silently left them out of totals; the Google version counts them.
- **Tested** with mocks: build runs end to end, data import from a differently shaped source, KPI formulas recalculated in LibreOffice and matched the Excel file's saved values. **Not tested in real Google Sheets**: pivot creation, QUERY-based rankings and trend, charts, slicer creation, visual styling, reading the real source sheet.

## Other projects in this repository
- `sales-dashboard/`: Angular Sales Insights Dashboard starter with **sample data only**. Still open: the secure back end, Google sign-in and roles, and the requirement questions (data source, definitions, targets, audiences, automation).
- `pipeline/`, `config/`, `templates/`, `.claude/skills/daewoo-daily-analysis/`: the daily Meta Ads and lead reporting pipeline (see the main README).

## Open items
- Decide the early-month projection behaviour (above).
- Check one brand's leads-per-month figure against its requirement sheet (a mismatch was flagged and is not yet resolved).
- Angular dashboard: real data back end and the requirement questions.
- Tracker and leader-file scripts: re-save them here (without IDs and e-mail addresses) once the user pastes them.
