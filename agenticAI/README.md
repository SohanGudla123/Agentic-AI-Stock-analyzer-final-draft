# 📈 Trade Predictor — AI-Powered Financial Research Assistant

> **Track A (Essential)** — Indian Stock Market Analysis powered by Gemini AI, LangChain, Yahoo Finance, Finnhub, and VADER Sentiment.

---

## 🚀 Features

| Feature | Details |
|---|---|
| **AI Assistant** | Google Gemini 2.0 Flash via LangChain agents with financial tools |
| **Real-time Data** | Live NSE/BSE quotes via Finnhub + Yahoo Finance |
| **Stock Analyzer** | Price charts, RSI, MACD, Bollinger Bands |
| **Fundamental Analysis** | P/E, EPS, Debt/Equity, ROE, Revenue Growth, Book Value |
| **Stock Comparison** | Side-by-side comparison with normalized % chart |
| **Portfolio Tracker** | P&L, CAGR, asset allocation, PDF/CSV export |
| **News Sentiment** | VADER + keyword scoring on Finnhub news |
| **Market Dashboard** | NIFTY 50, SENSEX, BANK NIFTY, sector heatmap |
| **Personal Finance** | SIP calculator, EMI calculator, expense tracker |
| **SQLite Persistence** | Watchlist + portfolio survive page refresh |

---

## 📦 Project Structure

```
agenticAI/
├── anti-gravity-app/          # React + Vite Frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx      # Market overview
│   │   │   ├── Analyzer.jsx       # Stock analyzer
│   │   │   ├── Assistant.jsx      # AI chatbot
│   │   │   ├── Compare.jsx        # Stock comparison
│   │   │   ├── Portfolio.jsx      # Portfolio tracker
│   │   │   ├── MarketTrends.jsx   # FII/DII, global
│   │   │   ├── PersonalFinance.jsx # SIP/EMI calculators
│   │   │   └── NewsFeed.jsx       # News & sentiment
│   │   ├── services/
│   │   │   └── stockApi.js        # Finnhub + mock data
│   │   └── components/
│   └── track-a/
│       ├── app.py                 # Streamlit app (Track A)
│       └── requirements.txt
└── backend/                   # FastAPI Python Backend
    ├── main.py                # All API endpoints
    ├── agent.py               # LangChain + Gemini agent
    ├── database.py            # SQLite CRUD
    └── requirements.txt
```

---

## ⚙️ Setup & Installation

### Prerequisites
- Python 3.10+
- Node.js 18+
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/SohanGudla123/Agentic-AI-Stock-analyzer.git
cd agenticAI
```

### 2. Backend Setup
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # Linux/Mac

pip install -r requirements.txt

# Create .env file
copy .env.example .env
# Edit .env and add your GEMINI_API_KEY
```

**`.env` file:**
```env
GEMINI_API_KEY=your_gemini_api_key_here
STOCK_API_PROVIDER=twelvedata
STOCK_API_KEY=                    # Optional: Twelve Data key
```

**Start the backend:**
```bash
uvicorn main:app --reload --port 8000
```

### 3. Frontend Setup (React App)
```bash
cd anti-gravity-app
npm install
npm run dev
```
Open **http://localhost:5173**

### 4. Track A Streamlit App
```bash
cd anti-gravity-app/track-a
pip install -r requirements.txt
streamlit run app.py
```
Open **http://localhost:8501**

---

## 🇮🇳 Indian Stock Symbol Examples

Use these symbols in the app:

| Company | NSE Symbol | Sector |
|---|---|---|
| Reliance Industries | `RELIANCE.NS` | Energy |
| Tata Consultancy Services | `TCS.NS` | Technology |
| Infosys | `INFY.NS` | Technology |
| HDFC Bank | `HDFCBANK.NS` | Financial Services |
| Wipro | `WIPRO.NS` | Technology |
| State Bank of India | `SBIN.NS` | Financial Services |
| ICICI Bank | `ICICIBANK.NS` | Financial Services |
| ITC Ltd | `ITC.NS` | Consumer Goods |
| Bajaj Finance | `BAJFINANCE.NS` | Financial Services |
| Maruti Suzuki | `MARUTI.NS` | Automobile |
| Tata Steel | `TATASTEEL.NS` | Basic Materials |
| Bharti Airtel | `BHARTIARTL.NS` | Telecom |

**BSE stocks** use `.BO` suffix: `RELIANCE.BO`, `TCS.BO`

---

## 🔑 API Keys Required

| API | Purpose | Free Tier | Get Key |
|---|---|---|---|
| **Google Gemini** | AI Assistant (LangChain agent) | ✅ Yes | [aistudio.google.com](https://aistudio.google.com) |
| **Finnhub** | Live quotes, news, candles | ✅ Yes (60 req/min) | [finnhub.io](https://finnhub.io) |
| **Twelve Data** | Optional: Real-time predictions | ✅ Yes (800 req/day) | [twelvedata.com](https://twelvedata.com) |
| **Yahoo Finance** | Fundamentals, history | ✅ No key needed | Built-in via `yfinance` |

---

## 🧠 AI Assistant Examples

Ask the Gemini-powered assistant:

```
"Analyze RELIANCE fundamentals"
"What is the RSI for TCS?"
"Compare INFY vs WIPRO"
"Should I buy HDFCBANK now?"
"Show BAJFINANCE news sentiment"
"What is the sector trend for IT stocks?"
```

---

## 📡 Backend API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/stock/{ticker}` | Stock quote + info |
| `GET` | `/api/stock/{ticker}/history?range=1M` | Price history |
| `GET` | `/api/stock/{ticker}/prediction` | Price prediction |
| `GET` | `/api/stock/{ticker}/fundamentals` | Deep fundamentals |
| `POST` | `/api/chat` | LangChain AI chat |
| `GET` | `/api/watchlist` | Get saved watchlist |
| `POST` | `/api/watchlist` | Add to watchlist |
| `DELETE` | `/api/watchlist/{symbol}` | Remove from watchlist |
| `GET` | `/api/portfolio` | Get portfolio holdings |
| `POST` | `/api/portfolio` | Add holding |
| `DELETE` | `/api/portfolio/{id}` | Remove holding |
| `GET` | `/api/health` | Health check |

**API Docs:** http://localhost:8000/docs (Swagger UI)

---

## 🚢 Deployment

### Streamlit Cloud (Track A)
1. Push to GitHub
2. Visit [share.streamlit.io](https://share.streamlit.io)
3. Point to `anti-gravity-app/track-a/app.py`
4. Add `GEMINI_API_KEY` in Streamlit secrets

### Vercel (React Frontend)
```bash
cd anti-gravity-app
npm run build
# Deploy dist/ folder to Vercel
```

---

## 🏆 Track A Grading Checklist

- ✅ **Financial Functionality (40 pts)**: LangChain agent + 3 tools (quote, fundamentals, sentiment) + SQLite database
- ✅ **Data Accuracy (20 pts)**: RSI, MACD, Bollinger Bands, P/E, Debt/Equity, Revenue Growth, Indian market hours
- ✅ **User Interface (15 pts)**: Interactive charts, sector heatmap, portfolio cards, PDF export
- ✅ **Deployment (15 pts)**: Streamlit Cloud ready, backend health endpoint
- ✅ **Documentation (10 pts)**: This README with Indian stock examples

---

## 🛡️ Disclaimer

This application is for **educational and research purposes only**. It does not constitute financial advice. Always consult a SEBI-registered financial advisor before making investment decisions.

---

## 👥 Team

Built as part of the **AI-Powered Financial Research Assistant** project.
- **LLM**: Google Gemini 2.0 Flash
- **Agent Framework**: LangChain
- **Data**: Yahoo Finance, Finnhub, VADER NLP
- **UI**: React + Vite + Framer Motion | Streamlit
- **Backend**: FastAPI + SQLite
