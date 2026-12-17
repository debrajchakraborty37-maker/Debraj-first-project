# Apps Script: sales and marketing performance reporting

Google Sheets reporting scripts. Each folder holds one `Code.gs` to paste into **Extensions > Apps Script** of the matching Google Sheet.

| Folder | What it builds |
|---|---|
| `sales-leader-brand-performance/` | Tabs **Leader Performance** (MTD, formerly "Performance"), **FTD Performance**, **Master Dashboard**, **Brand Performance** (Brand in column A, Sales Leader in column B), **MTM-Trends** and **MTM-Trends Dashboard** (brand-wise gap analysis, Sales vs Performance Marketing, Quality ~ TAT regression). Menu **Performance** also has **Send Email**: one action-oriented e-mail (month-end lead projection, actions with owner and date, brand and sales-leader gaps, CPL and cost per CRM lead). |
| `google-sheets-sales-dashboard/` | Google Sheets version of the Excel "Sales Insights Dashboard" tab: Date and Metric dropdowns, KPI tiles, 4 charts and **slicers** (Brand, Location, Month) on a pivot. Copies the data from the sales data sheet (menu **Set source sheet**, optional hourly auto-sync). |
| `tat-source-sheet/` | Imports the daily TeleCRM CSV exports from a Drive folder into the "Source Data" tab (refresh button, auto-continues past the 6-minute limit). |

## Set-up
1. Open the target Google Sheet, then **Extensions > Apps Script**, select all in `Code.gs`, paste the matching file, save.
2. Replace every `PASTE_...` placeholder at the top of the file with the real value (a Google Sheet / Drive folder ID is the long text in the URL; `EMAIL_TO` takes one or more e-mail addresses). The real IDs and addresses are deliberately not stored in this public repository.
   - `sales-leader-brand-performance`: `OUT_SHEET_ID` (this sheet), `MASTER_ID`, `EBG_ID`, `MTM.TAT_SHEET_ID`, `EMAIL_TO`.
   - `google-sheets-sales-dashboard`: nothing to edit. After pasting, use the menu **Sales Dashboard > 1. Set source sheet** and paste the link of the sales data sheet.
   - `tat-source-sheet`: `SHEET_ID`, `FOLDER_ID`.
3. Reload the sheet and use the menu (**Performance**, **Sales Dashboard** or **TAT Source**).

## Notes
- Manual refresh only, except the optional hourly auto-sync of the sales dashboard (menu switch).
- The code was tested against mocks of Apps Script using real exports, not by running inside Google Sheets (see `docs/PROJECT_NOTES.md` for exactly what was and was not tested). No lead or sales data is stored here.
- The Sales Leader Performance tracker script is not in this folder (see `docs/PROJECT_NOTES.md`).
