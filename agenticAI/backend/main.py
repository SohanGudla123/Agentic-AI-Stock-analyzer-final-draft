import os
import time
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx
import yfinance as yf
import pandas as pd
from cachetools import TTLCache

from database import init_db, get_watchlist, add_to_watchlist, remove_from_watchlist
from database import get_portfolio, add_to_portfolio, remove_from_portfolio
from database import save_chat, get_chat_history
from agent import chat as agent_chat, get_fundamentals, compare_stocks

load_dotenv()

API_KEY = os.environ.get("STOCK_API_KEY")
STOCK_PROVIDER = os.environ.get("STOCK_API_PROVIDER", "twelvedata")

app = FastAPI(title="Trade Predictor API", version="2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Initialize database on startup ────────────────────────────────────────────
@app.on_event("startup")
def startup():
    init_db()

# ── Caching Layer ─────────────────────────────────────────────────────────────
_quote_cache = TTLCache(maxsize=50, ttl=60)       # 1 min
_history_cache = TTLCache(maxsize=50, ttl=300)     # 5 min
_fundamental_cache = TTLCache(maxsize=50, ttl=600) # 10 min


# ── Pydantic Models ───────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    query: str

class PortfolioAddRequest(BaseModel):
    symbol: str
    qty: float = 1
    buy_price: float = 0

class WatchlistRequest(BaseModel):
    symbol: str


# ── Twelve Data helpers ───────────────────────────────────────────────────────

def _fetch_twelvedata_price(ticker: str) -> float:
    if not API_KEY:
        raise RuntimeError("STOCK_API_KEY is not configured")

    url = "https://api.twelvedata.com/price"
    params = {"symbol": ticker, "apikey": API_KEY}
    response = httpx.get(url, params=params, timeout=10)
    data = response.json()

    if response.status_code != 200 or data.get("status") == "error":
        raise RuntimeError(data.get("message") or data.get("status") or "Failed to fetch price from Twelve Data")

    try:
        return float(data["price"])
    except (KeyError, TypeError, ValueError):
        raise RuntimeError("Invalid quote response from Twelve Data")


def _fetch_twelvedata_series(ticker: str, interval: str = "5min", outputsize: int = 10) -> list:
    if not API_KEY:
        raise RuntimeError("STOCK_API_KEY is not configured")

    url = "https://api.twelvedata.com/time_series"
    params = {
        "symbol": ticker,
        "interval": interval,
        "outputsize": outputsize,
        "apikey": API_KEY,
        "format": "JSON"
    }
    response = httpx.get(url, params=params, timeout=10)
    data = response.json()

    if response.status_code != 200 or data.get("status") == "error":
        raise RuntimeError(data.get("message") or data.get("status") or "Failed to fetch historical data from Twelve Data")

    values = data.get("values")
    if not values:
        raise RuntimeError("Twelve Data returned empty history")

    values = list(reversed(values))
    prices = [float(item["close"]) for item in values if item.get("close") is not None]
    if not prices:
        raise RuntimeError("Twelve Data returned invalid price history")

    return prices


def _predict_price(prices: list) -> dict:
    if len(prices) < 2:
        return {"predicted": prices[-1] if prices else 0.0, "trend": 0.0, "signal": "HOLD"}

    last_price = prices[-1]
    movements = [prices[i] - prices[i - 1] for i in range(1, len(prices))]
    average_change = sum(movements) / len(movements)
    predicted_price = round(last_price + average_change, 2)
    trend_delta = round(((predicted_price - last_price) / last_price) * 100, 2) if last_price else 0.0

    if trend_delta > 1.0:
        signal = "BUY"
    elif trend_delta < -1.0:
        signal = "SELL"
    else:
        signal = "HOLD"

    return {"predicted": predicted_price, "trend": trend_delta, "signal": signal}


# ── Validation helper ─────────────────────────────────────────────────────────

def _validate_ticker(ticker: str) -> str:
    """Validate and normalize an Indian stock ticker."""
    ticker = ticker.strip().upper()
    if not ticker:
        raise HTTPException(status_code=400, detail="Stock symbol cannot be empty")
    # Allow common formats: RELIANCE.NS, RELIANCE.BO, ^NSEI, plain RELIANCE
    if not all(c.isalnum() or c in ".^-_" for c in ticker):
        raise HTTPException(status_code=400, detail=f"Invalid stock symbol: {ticker}")
    return ticker


# ── Stock Endpoints ───────────────────────────────────────────────────────────

@app.get("/api/stock/{ticker}")
def get_stock_info(ticker: str):
    ticker = _validate_ticker(ticker)

    # Check cache
    if ticker in _quote_cache:
        return _quote_cache[ticker]

    try:
        stock = yf.Ticker(ticker)
        info = stock.info
        result = {
            "symbol": ticker,
            "price": info.get("currentPrice", info.get("regularMarketPrice", 0)),
            "previousClose": info.get("previousClose", 0),
            "open": info.get("open", 0),
            "volume": info.get("volume", 0),
            "high52": info.get("fiftyTwoWeekHigh", 0),
            "low52": info.get("fiftyTwoWeekLow", 0),
            "longName": info.get("longName", ticker),
            "sector": info.get("sector", "Unknown"),
            "industry": info.get("industry", "Unknown"),
        }
        _quote_cache[ticker] = result
        return result
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to fetch stock data: {str(e)}")


@app.get("/api/stock/{ticker}/history")
def get_stock_history(ticker: str, range: str = "1M"):
    ticker = _validate_ticker(ticker)
    cache_key = f"{ticker}_{range}"

    if cache_key in _history_cache:
        return _history_cache[cache_key]

    stock = yf.Ticker(ticker)

    period_map = {
        "1D": "1d",
        "1W": "5d",
        "1M": "1mo",
        "3M": "3mo",
        "1Y": "1y"
    }

    period = period_map.get(range, "1mo")
    interval = "1m" if period == "1d" else "1d"

    hist = stock.history(period=period, interval=interval)

    if hist.empty:
        return {"labels": [], "prices": []}

    if interval == "1m":
        labels = [d.strftime("%H:%M") for d in hist.index]
    else:
        labels = [d.strftime("%b %d") for d in hist.index]

    prices = [round(price, 2) for price in hist["Close"].tolist()]

    result = {"labels": labels, "prices": prices}
    _history_cache[cache_key] = result
    return result


@app.get("/api/stock/{ticker}/prediction")
def get_stock_prediction(ticker: str, interval: str = Query("5min"), outputsize: int = Query(10, ge=3, le=50)):
    ticker = _validate_ticker(ticker)

    if API_KEY and STOCK_PROVIDER == "twelvedata":
        try:
            prices = _fetch_twelvedata_series(ticker, interval=interval, outputsize=outputsize)
            prediction = _predict_price(prices)
            return {
                "symbol": ticker,
                "currentPrice": prices[-1],
                "predictedPrice": prediction["predicted"],
                "signal": prediction["signal"],
                "trendDelta": prediction["trend"],
                "provider": "twelvedata",
                "interval": interval,
                "historySamples": len(prices)
            }
        except RuntimeError as exc:
            raise HTTPException(status_code=502, detail=str(exc))

    stock = yf.Ticker(ticker)
    info = stock.info
    hist = stock.history(period="5d", interval="1d")

    if hist.empty:
        raise HTTPException(status_code=404, detail="Unable to load fallback price history")

    prices = [float(price) for price in hist["Close"].tolist() if price is not None]
    prediction = _predict_price(prices)
    return {
        "symbol": ticker,
        "currentPrice": info.get("currentPrice", info.get("regularMarketPrice", prices[-1] if prices else 0)),
        "predictedPrice": prediction["predicted"],
        "signal": prediction["signal"],
        "trendDelta": prediction["trend"],
        "provider": "yfinance-fallback",
        "historySamples": len(prices)
    }


# ── Fundamentals Endpoint ─────────────────────────────────────────────────────

@app.get("/api/stock/{ticker}/fundamentals")
def get_stock_fundamentals(ticker: str):
    ticker = _validate_ticker(ticker)

    if ticker in _fundamental_cache:
        return _fundamental_cache[ticker]

    import json
    result = json.loads(get_fundamentals(ticker))
    _fundamental_cache[ticker] = result
    return result


# ── Watchlist Endpoints ───────────────────────────────────────────────────────

@app.get("/api/watchlist")
def watchlist_list():
    return get_watchlist()

@app.post("/api/watchlist")
def watchlist_add(req: WatchlistRequest):
    return add_to_watchlist(req.symbol)

@app.delete("/api/watchlist/{symbol}")
def watchlist_remove(symbol: str):
    success = remove_from_watchlist(symbol)
    if not success:
        raise HTTPException(status_code=404, detail=f"{symbol} not in watchlist")
    return {"deleted": symbol}


# ── Portfolio Endpoints ───────────────────────────────────────────────────────

@app.get("/api/portfolio")
def portfolio_list():
    return get_portfolio()

@app.post("/api/portfolio")
def portfolio_add(req: PortfolioAddRequest):
    if req.qty <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be positive")
    if req.buy_price < 0:
        raise HTTPException(status_code=400, detail="Buy price cannot be negative")
    return add_to_portfolio(req.symbol, req.qty, req.buy_price)

@app.delete("/api/portfolio/{holding_id}")
def portfolio_remove(holding_id: int):
    success = remove_from_portfolio(holding_id)
    if not success:
        raise HTTPException(status_code=404, detail="Holding not found")
    return {"deleted": holding_id}


# ── Chat Endpoint (LangChain Agent) ──────────────────────────────────────────

@app.post("/api/chat")
async def chat_endpoint(req: ChatRequest):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    # Save user message
    save_chat("user", req.query)

    # Get chat history for context
    history = get_chat_history(limit=10)

    # Process through agent
    response = await agent_chat(req.query, history)

    # Save assistant response
    save_chat("assistant", response.get("text", ""))

    return response


# ── Health Check ──────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "provider": STOCK_PROVIDER,
        "hasApiKey": bool(API_KEY),
        "hasGemini": bool(os.environ.get("GEMINI_API_KEY")),
    }


# -- Agent Status endpoint --
@app.get('/api/agent-status')
def agent_status_endpoint():
    from agent import get_agent_status
    status = get_agent_status()
    return {'service': 'Trade Predictor FinAI', 'llm': 'Google Gemini via LangChain', **status}
