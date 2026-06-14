# 📈 Trade Predictor — AI-Powered Financial Research Assistant

> **Track B (Advanced)** — Comprehensive Fintech Platform for Indian Markets

![React](https://img.shields.io/badge/React-19-blue?logo=react) ![Vite](https://img.shields.io/badge/Vite-7-purple?logo=vite) ![Finnhub](https://img.shields.io/badge/Finnhub-Live_API-green) ![Chart.js](https://img.shields.io/badge/Chart.js-4-orange)

---

## 🚀 Features

### 📊 Market Dashboard
- Live NIFTY 50, SENSEX, BANK NIFTY, INDIA VIX cards with sparklines
- Top gainers & losers leaderboard
- Volume leaders bar chart
- Interactive sector heatmap (color-intensity by performance)
- Real-time refresh via Finnhub API

### 🔍 Stock Analyzer (per-stock deep dive via `/analyzer/:symbol`)
- Live price quote from **Finnhub API**
- Interactive chart with **Price + Bollinger Bands**, **RSI (14)**, and **MACD** tabs
- Time range selector: 1D · 1W · 1M · 3M · 1Y
- 52-week range progress bar
- Company fundamentals: P/E, EPS, Market Cap, Dividend Yield
- Integrated news feed with **AI sentiment analysis**
- Watchlist button (per-session)

### 🤖 AI Financial Assistant
- Conversational chatbot with rich inline **stock cards** (live Finnhub data)
- Understands natural language: tickers, market queries, SIP questions
- Suggestion chips & quick action sidebar
- Chat history persisted to **localStorage**
- Animated typing indicator

### 📈 Market Trends
- **Sector Performance** heatmap & bar chart (NSE sectors)
- **FII/DII Flow** monthly bar chart
- **Global Markets** comparison (S&P 500, NASDAQ, FTSE, Nikkei, Hang Seng, DAX)
- **52-Week Leaders** gainers & losers table

### 💼 Portfolio Tracker
- Add/remove holdings (symbol, quantity, buy price)
- Real-time P&L, unrealized gains, return %
- Portfolio performance line chart
- **Asset allocation doughnut chart**
- Export portfolio as **CSV**

### 🏦 Personal Finance Hub
- **SIP Calculator** — slider-driven, animated growth chart + breakdown donut
- **EMI Calculator** — amortization chart showing principal vs interest over tenure
- **Expense Tracker** — add categories, visualize with doughnut chart

### 📰 News Feed
- Live company news via **Finnhub company-news API**
- General market news via **Finnhub market news API**
- Filter by stock/topic
- AI **sentiment badges** (Bullish/Bearish/Neutral) per article

### 🔎 Smart Stock Search
- Global search in Navbar with live price suggestions
- Keyboard navigation (Enter to navigate, Esc to close)
- Navigates to `/analyzer/:symbol`

---

## 🛠️ Tech Stack

| Layer       | Technology |
|-------------|-----------|
| Framework   | React 19 + Vite 7 |
| Routing     | React Router v7 |
| Charts      | Chart.js 4 + react-chartjs-2 |
| Animations  | Framer Motion |
| Icons       | Lucide React |
| Data API    | **Finnhub.io** (live) + rich mock fallbacks |
| Styling     | Vanilla CSS (glassmorphism design system) |
| State       | React hooks + localStorage |

---

## ⚡ Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## 🔑 API Configuration

The app uses **Finnhub** for live financial data. The API key is pre-configured in `src/services/stockApi.js`.

To use your own key, replace the `FINNHUB_KEY` constant:

```js
// src/services/stockApi.js
const FINNHUB_KEY = 'your_finnhub_api_key';
```

### Finnhub Endpoints Used

| Feature          | Endpoint |
|------------------|---------|
| Real-time quote  | `GET /quote?symbol=NSE:RELIANCE` |
| Company profile  | `GET /stock/profile2?symbol=NSE:RELIANCE` |
| OHLCV candles    | `GET /stock/candle?symbol=NSE:RELIANCE&resolution=D` |
| Company news     | `GET /company-news?symbol=NSE:RELIANCE&from=...&to=...` |
| Market news      | `GET /news?category=general` |
| Index quotes     | `GET /quote?symbol=^NSEI` |

> 📝 **Note:** All API calls fall back to rich mock data if Finnhub is unreachable or returns empty results, so the app always looks and works great.

### Indian Stock Symbol Format
Finnhub uses `NSE:SYMBOL` format. The `stockApi.js` service **auto-converts** `.NS` suffix:
- `RELIANCE.NS` → `NSE:RELIANCE`
- `TCS.NS`      → `NSE:TCS`

---

## 📁 Project Structure

```
src/
├── services/
│   └── stockApi.js          # Finnhub integration + mock data
├── components/
│   ├── layout/
│   │   ├── AppLayout.jsx    # Main shell
│   │   ├── Navbar.jsx       # Live ticker + StockSearch
│   │   └── Sidebar.jsx      # Navigation
│   ├── StockSearch.jsx      # Global search dropdown
│   ├── NewsCard.jsx         # News article card
│   ├── SentimentBadge.jsx   # Bullish/Bearish/Neutral pill
│   ├── MetricBar.jsx        # 52W range bar
│   └── LoadingSkeleton.jsx  # Shimmer loading state
├── pages/
│   ├── LandingPage.jsx      # Hero page with floating widgets
│   ├── Dashboard.jsx        # Market overview (live NIFTY/SENSEX)
│   ├── Analyzer.jsx         # Per-stock deep dive
│   ├── Assistant.jsx        # AI chatbot
│   ├── MarketTrends.jsx     # Sector / FII / Global trends
│   ├── Portfolio.jsx        # Holdings tracker + optimizer
│   ├── PersonalFinance.jsx  # SIP / EMI / Expense tracker
│   ├── NewsFeed.jsx         # News + sentiment
│   └── HistoryPage.jsx      # Query history (localStorage)
├── index.css                # Design system (glassmorphism)
└── App.jsx                  # Router
```

---

## 🎨 Design System

- **Theme:** Deep navy glassmorphism dark mode
- **Palette:** `#3B82F6` (neon blue) · `#2DD4BF` (electric teal) · `#8B5CF6` (purple)
- **Fonts:** Poppins (headings) · Inter (body) · JetBrains Mono (numbers)
- **Animations:** Framer Motion page transitions, floating widgets, animated ticker

---

## 📋 Track Alignment: Achieving 100% Compliance

This repository contains **two distinct deliverables** to perfectly match the requirements of both tracks:

### 1. Track A (Essential) — Streamlit App (`/track-a`)
For users who want the essential experience, we built a standalone Streamlit application.
- **Tech**: Python, Streamlit, `yfinance`, Plotly, NLTK
- **Features**: Basic stock retrieval, interactive charting, VADER sentiment analysis, and a simple rule-based chatbot.
- **Run it**: `cd track-a && pip install -r requirements.txt && streamlit run app.py`

### 2. Track B (Advanced) — Comprehensive Fintech Platform (`/` and `/backend`)
The main repository is a production-grade React SPA powered by a FastAPI backend.
- **Tech (Frontend)**: React 19, Vite, Chart.js, Framer Motion
- **Tech (Backend)**: FastAPI, LangGraph, HuggingFace Transformers, PyPortfolioOpt
- **Features**:
  - **Live WebSockets**: `ws://localhost:8000/ws/live` streams market data to the Dashboard.
  - **LangGraph Agent**: The AI Assistant uses a directed graph workflow (`backend/agent.py`) for complex financial reasoning.
  - **Transformer Sentiment**: News sentiment is powered by `distilbert-base-uncased-finetuned-sst-2-english`.
  - **Portfolio Optimization**: The Portfolio page uses Modern Portfolio Theory (MPT) to calculate the Efficient Frontier and return optimal stock weights for the Maximum Sharpe Ratio.
- **Run it**:
  - Backend: `cd backend && pip install -r requirements.txt && uvicorn main:app --reload`
  - Frontend: `npm run dev`

---

## 📄 License

MIT — Built as part of the AI-Powered Financial Research Assistant project.
