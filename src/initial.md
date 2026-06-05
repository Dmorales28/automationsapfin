# Requirements

## Summary
A Financial Dashboard web app for a SAP S/4Hana Cloud Private customer that allows finance teams to upload an Excel file containing three sheets: the RES-T financial report, a "Trabajo" (work) sheet, and a "Matriz" (matrix) sheet. The app parses the uploaded Excel file, displays KPI cards and visual charts on a main dashboard, and provides a dedicated viewer for the full RES-T financial report table. The architecture is designed to be forward-compatible with a direct SAP S/4Hana integration in the future.

## Use cases

- Shell & Navigation
  1) User opens the app and sees a top navigation bar with the app logo/title and links to the main sections: Dashboard, RES-T Report, Trabajo, and Matriz.
  2) User can navigate between pages from any section.
  3) A persistent "Upload Excel" button/area is accessible from the top navigation or a dedicated upload page.

- Excel Upload & Parsing
  1) User clicks "Upload Excel" and selects a .xlsx file containing the RES-T, Trabajo, and Matriz sheets.
  2) The app reads and parses all three sheets client-side using SheetJS (xlsx library).
  3) Parsed data is stored in app state and made available to all pages.
  4) A success toast notification is shown after successful parsing; errors are shown if the file is invalid or sheets are missing.

- Financial Dashboard (KPIs & Charts)
  1) User navigates to the Dashboard page.
  2) The page shows a set of KPI cards summarizing key financial metrics extracted from the RES-T sheet (e.g., Total Revenue, Total Expenses, Net Result, Gross Margin %).
  2) A bar chart displays revenue vs. expenses by period/category from the RES-T sheet.
  3) A line chart displays the net result trend over periods.
  4) A donut/pie chart shows the cost structure breakdown from the Matriz sheet.
  5) The Trabajo sheet contributes a KPI or chart showing work-related financial metrics (e.g., labor cost, headcount cost ratio).
  6) All charts and KPIs update automatically when a new Excel file is uploaded.

- RES-T Financial Report Viewer
  1) User navigates to the RES-T Report page.
  2) The full RES-T sheet data is displayed in a scrollable, formatted data table with column headers and row labels.
  3) User can search/filter rows by account name or code.
  4) Numeric values are formatted as currency (with thousand separators and 2 decimal places).
  5) Positive and negative values are color-coded (green/red) for quick reading.

- Trabajo Sheet Viewer
  1) User navigates to the Trabajo page.
  2) The Trabajo sheet data is displayed in a formatted, scrollable table.
  3) User can filter/search rows.
  4) Key columns are highlighted for readability.

- Matriz Sheet Viewer
  1) User navigates to the Matriz page.
  2) The Matriz sheet is displayed as a structured table with proper column and row headers.
  3) User can scroll horizontally and vertically through the matrix data.

## Plan

### Shell & Navigation
1. [x] Create a multi-page app shell with a top navigation bar containing the app title "SAP Financial Dashboard", and nav links: Dashboard, RES-T Report, Trabajo, Matriz.
2. [x] Add a prominent "Upload Excel" button in the navigation bar (top-right area).
3. [x] Implement client-side routing/page state to switch between Dashboard, RES-T Report, Trabajo, and Matriz pages.
4. [x] Create a global app-level state (React context or useState at app root) to hold parsed sheet data: `restData`, `trabajoData`, `matrizData`, and `fileName`.
5. [x] Add a footer with a note: "Future integration: SAP S/4Hana Cloud Private direct connection."

### Excel Upload & Parsing
1. [x] Install and import the `xlsx` (SheetJS) library for client-side Excel parsing.
2. [x] Create an `ExcelUploader` component with a file input (accepting .xlsx/.xls) and a styled upload area (drag-and-drop + click to browse).
3. [x] On file selection, use SheetJS to read all sheets from the workbook.
4. [x] Identify sheets by name (case-insensitive match for "RES-T" or "REST", "Trabajo", "Matriz") and parse each to a JSON array of objects.
5. [x] Save parsed data into global app state; display a success toast with the file name and sheet summary (e.g., "3 sheets loaded").
6. [x] Handle errors: show a toast error if file is not a valid Excel file or if expected sheets are not found, listing which sheets are missing.
7. [x] Show a placeholder/empty-state illustration on Dashboard and viewer pages when no file has been uploaded yet, with a call-to-action to upload.

### Financial Dashboard (KPIs & Charts)
1. [x] Create the Dashboard page layout with a two-row KPI card section at the top and a charts section below.
2. [x] Implement a `parseFinancialKPIs(restData)` utility that extracts: Total Revenue, Total Expenses, Net Result, Gross Margin % from the RES-T sheet data.
3. [x] Render 6 KPI cards (using shadcn Card): Total Revenue, Total Costs, Gross Margin, Op. Result, EBITDA, Admin Expenses.
4. [x] Bar chart: Revenue vs Costs by segment (Recharts, ResponsiveContainer).
5. [x] Pie chart: Revenue breakdown by segment.
6. [x] Donut chart: Cost structure top 8 categories from Trabajo sheet.
7. [x] Segment summary table with revenue, costs, op. result per segment.
8. [x] "Last updated" label with file name and upload timestamp.

### RES-T Financial Report Viewer
1. [x] Scrollable table with sticky header, green/red numeric formatting, search filter, CSV export.

### Trabajo Sheet Viewer
1. [x] Scrollable paginated table (100 rows/page), search filter, highlighted numeric columns.

### Matriz Sheet Viewer
1. [x] Scrollable paginated table (150 rows/page), alternating row colors, search filter.
