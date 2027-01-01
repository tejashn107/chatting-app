# PrismChart Studio

A complete, commercial-grade **Full-Stack Charting, Analytics, AI Visualization & Dashboard Platform** built with **React 18 + TypeScript + Tailwind CSS + Framer Motion**, powered by **Apache ECharts**, **Chart.js**, and **Plotly.js**, backed by **Node.js + Express.js** and **PostgreSQL / zero-config embedded SQLite**.

---

## Key Capabilities

1. **46+ Chart Types Across 5 Categories**
   - **Basic Charts**: Bar, Column, Line (Chart.js), Area, Pie, Donut, Scatter, Bubble, Histogram, Radar
   - **Advanced Charts**: Heatmap, Waterfall, Funnel, Treemap, Sunburst, Sankey Diagram, Box Plot (Plotly.js), Violin Plot (Plotly.js), Candlestick, Gantt, Gauge, Bullet, Pareto, Marimekko (Plotly.js)
   - **Statistical Charts**: Normal Distribution, Bell Curve, Linear Regression, Correlation Matrix, Q-Q Probability Plot (Plotly.js), SPC Control Chart, Frequency Distribution, Cumulative Distribution (CDF)
   - **Financial Charts**: Stock Price, Candlestick + Moving Average, OHLC (Plotly.js), Volume Dual-Pane, Portfolio Performance, Revenue + MA, Profit & Loss, Financial Forecast
   - **Comparison Charts**: Multiple Bar, Grouped Bar (Chart.js), Stacked Bar, Multi-Line, Before & After, Year-over-Year Comparison
2. **24+ Live Chart Customization Controls** — Title/subtitle, X/Y axes, fonts, colors, background, border, gridlines, legend position, data labels, tooltips, line thickness, bar width/spacing, gradients, custom color palette creator, animations, orientation, currency/percent/compact formatting, zoom/pan, dual Y-axis, reference lines, annotations, and high-contrast accessibility.
3. **Spreadsheet Data Manager** — Manual spreadsheet editing, add/delete rows & columns, copy/paste TSV/CSV, import CSV (`PapaParse`), Excel (`.xlsx/.xls` via `SheetJS`), and JSON, sample datasets, sort, filter, search, deduplicate, missing-value imputation, and numeric validation.
4. **Statistical Analytics Module** — Total, Average, Median, Min, Max, Std Deviation, Variance, % Share, Growth Rate, 3-Period Moving Average, OLS Linear Regression ($R^2$, slope, intercept), and Pearson Correlation Matrix.
5. **AI Chart Assistant** — Natural-language chart generation, trend explanation, and Z-score anomaly detection. Works out-of-the-box via the built-in NLP engine and optionally connects to `GEMINI_API_KEY` or `OPENAI_API_KEY`.
6. **10-Category Template Library & Multi-Page Dashboard Builder** — Drag-and-drop widget layout, resizable widths, KPI cards, text blocks, tables, filters, date selectors, and multi-page PDF export.
7. **Export Engine** — Export charts as **PNG**, **JPG**, **SVG**, and **PDF** (1x/2x/3x scale, custom dimensions, transparent background, print-ready) and datasets as **CSV**, **Excel (.xlsx)**, and **JSON**.

---

## Project Structure

```text
chart_studio/
├── package.json
├── docker-compose.yml               # Optional PostgreSQL 16 service
├── .env.example                     # Environment configuration template
├── server/
│   ├── index.ts                     # Express API + static frontend serving
│   ├── db/
│   │   ├── schema.sql               # PostgreSQL & SQLite compatible schema
│   │   └── index.ts                 # Dual pg / node:sqlite adapter + demo seed
│   ├── middleware/auth.ts           # JWT authentication & scrypt verification
│   ├── routes/                      # auth, projects, datasets, charts, dashboards, settings, ai
│   └── tests/api.test.ts            # End-to-end backend API tests
└── client/
    ├── src/
    │   ├── charts/                  # ECharts option builder + Chart.js + Plotly.js renderer
    │   ├── components/              # CustomizerPanel, ExportModal
    │   ├── data/                    # 46-chart catalog, 10 sample datasets, 10 templates
    │   ├── pages/                   # Home, Projects, ChartStudio, DataManager, Analytics, AI, Templates, DashboardBuilder, Settings
    │   └── utils/                   # analytics, dataParser (PapaParse/SheetJS), exporter (jsPDF), api
```

---

## Installation & Running Locally

### 1. Install Dependencies
```bash
cd chart_studio
npm install --prefix server
npm install --prefix client
```

### 2. Configure Environment (Optional)
Copy `.env.example` to `server/.env`:
```bash
cp .env.example server/.env
```
- **Zero-config Database (Default):** Leave `DATABASE_URL` empty to use the embedded SQLite database (`server/data/prismchart.sqlite`).
- **PostgreSQL Database (Optional):** Start Postgres with `docker compose up -d` and set `DATABASE_URL=postgres://prismchart:prismchart_secret@localhost:5432/prismchart`.
- **AI API Keys (Optional):** Set `GEMINI_API_KEY` or `OPENAI_API_KEY`. If omitted, the built-in local NLP & outlier engine handles all prompts automatically.

### 3. Build & Run
**Development mode (2 terminals):**
```bash
# Terminal 1 — Backend API (http://localhost:4000)
npm --prefix server run dev

# Terminal 2 — Frontend Vite Dev Server (http://localhost:5173)
npm --prefix client run dev
```

**Production build (single server serving API + React build):**
```bash
npm run build
npm start
```
Then open `http://localhost:4000` (or `http://localhost:5173` in dev mode) and sign in with the pre-seeded demo account:
- **Email:** `demo@prismchart.io`
- **Password:** `Demo1234!`

---

## Running Automated Tests
```bash
npm --prefix server run test
npm --prefix client run build
```
