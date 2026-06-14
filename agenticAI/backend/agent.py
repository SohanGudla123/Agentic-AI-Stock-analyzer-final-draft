"""
╔══════════════════════════════════════════════════════════════════════╗
║  Trade Predictor — Gemini AI Financial Research Agent               ║
║                                                                      ║
║  Google API Key Flow:                                                ║
║  .env (GEMINI_API_KEY) ──► google.genai.Client ──► Gemini 2.5 Flash ║
║                                                                      ║
║  Architecture:                                                       ║
║  User Query ──► FastAPI /api/chat ──► GeminiFinancialAgent           ║
║                     │                        │                       ║
║                     ▼                        ▼                       ║
║               SQLite history          LangChain tools:               ║
║                                       - get_stock_price              ║
║                                       - get_fundamentals             ║
║                                       - get_news_sentiment           ║
║                                       - compare_stocks               ║
║                                       - get_market_overview          ║
╚══════════════════════════════════════════════════════════════════════╝
"""

import os
import json
import time
import logging
from typing import Optional
from dotenv import load_dotenv
import yfinance as yf

load_dotenv()

# ── Logging ────────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("trade_predictor.agent")

# ── API Key Configuration ──────────────────────────────────────────────────────
GEMINI_API_KEY: str = os.environ.get("GEMINI_API_KEY", "")

# Model preference order (try from best to most available)
GEMINI_MODELS = [
    "gemini-2.5-flash",    # Best quality, newest
    "gemini-2.0-flash",    # Fast, capable
    "gemini-2.0-flash-lite", # Lightest, highest quota
]


# ══════════════════════════════════════════════════════════════════════════════
#  FINANCIAL TOOL FUNCTIONS
#  These are called by the LangChain agent when Gemini decides it needs data.
# ══════════════════════════════════════════════════════════════════════════════

def get_stock_price(symbol: str) -> str:
    """
    Tool: Fetch real-time stock price and key market metrics.
    
    Args:
        symbol: NSE stock symbol with .NS suffix (e.g., RELIANCE.NS, TCS.NS)
    
    Returns:
        JSON string with price, change %, volume, market cap, P/E, sector
    """
    logger.info(f"[Tool] get_stock_price called for: {symbol}")
    
    # Normalize symbol
    sym = symbol.upper().strip()
    if not sym.endswith(('.NS', '.BO')):
        sym = sym + '.NS'
    
    try:
        ticker = yf.Ticker(sym)
        info   = ticker.info
        
        price      = info.get("currentPrice") or info.get("regularMarketPrice") or 0
        prev_close = info.get("previousClose") or price
        change     = round(price - prev_close, 2)
        change_pct = round((change / prev_close * 100), 2) if prev_close else 0
        market_cap = info.get("marketCap", 0)
        
        result = {
            "symbol":       sym,
            "longName":     info.get("longName", sym),
            "price":        price,
            "change":       change,
            "changePct":    change_pct,
            "direction":    "▲ UP" if change >= 0 else "▼ DOWN",
            "previousClose": prev_close,
            "open":         info.get("open", 0),
            "dayHigh":      info.get("dayHigh", 0),
            "dayLow":       info.get("dayLow", 0),
            "volume":       info.get("volume", 0),
            "volumeFormatted": f"{info.get('volume', 0) / 1e6:.2f}M shares",
            "marketCapCr":  f"₹{market_cap / 1e7:,.0f} Crores" if market_cap else "N/A",
            "pe":           info.get("trailingPE"),
            "sector":       info.get("sector", "Unknown"),
            "industry":     info.get("industry", "Unknown"),
            "exchange":     info.get("exchange", "NSE"),
        }
        
        logger.info(f"[Tool] get_stock_price success: {sym} @ ₹{price}")
        return json.dumps(result, indent=2)
        
    except Exception as e:
        logger.error(f"[Tool] get_stock_price error for {sym}: {e}")
        return json.dumps({"error": str(e), "symbol": sym})


def get_fundamentals(symbol: str) -> str:
    """
    Tool: Fetch deep fundamental analysis data for a stock.
    
    Args:
        symbol: NSE stock symbol with .NS suffix
    
    Returns:
        JSON with P/E, EPS, Book Value, Debt/Equity, ROE, Revenue Growth,
        Earnings Growth, Dividend Yield, Price/Book ratio
    """
    logger.info(f"[Tool] get_fundamentals called for: {symbol}")
    
    sym = symbol.upper().strip()
    if not sym.endswith(('.NS', '.BO')):
        sym = sym + '.NS'
    
    try:
        ticker = yf.Ticker(sym)
        info   = ticker.info
        
        def safe_pct(val):
            return f"{val * 100:.2f}%" if val is not None else None
        
        result = {
            "symbol":         sym,
            "longName":       info.get("longName", sym),
            "sector":         info.get("sector", "Unknown"),
            "industry":       info.get("industry", "Unknown"),
            # Valuation
            "trailingPE":     info.get("trailingPE"),
            "forwardPE":      info.get("forwardPE"),
            "priceToBook":    info.get("priceToBook"),
            "eps":            info.get("trailingEps"),
            "bookValue":      info.get("bookValue"),
            # Financial Health
            "debtToEquity":   info.get("debtToEquity"),
            "currentRatio":   info.get("currentRatio"),
            "quickRatio":     info.get("quickRatio"),
            # Returns & Growth
            "returnOnEquity":     safe_pct(info.get("returnOnEquity")),
            "returnOnAssets":     safe_pct(info.get("returnOnAssets")),
            "revenueGrowth":      safe_pct(info.get("revenueGrowth")),
            "earningsGrowth":     safe_pct(info.get("earningsGrowth")),
            "profitMargins":      safe_pct(info.get("profitMargins")),
            "grossMargins":       safe_pct(info.get("grossMargins")),
            # Income
            "dividendYield":      safe_pct(info.get("dividendYield")),
            "payoutRatio":        safe_pct(info.get("payoutRatio")),
            # Range
            "fiftyTwoWeekHigh":   info.get("fiftyTwoWeekHigh"),
            "fiftyTwoWeekLow":    info.get("fiftyTwoWeekLow"),
            "fiftyDayAverage":    info.get("fiftyDayAverage"),
            "twoHundredDayAverage": info.get("twoHundredDayAverage"),
        }
        
        logger.info(f"[Tool] get_fundamentals success: {sym}")
        return json.dumps(result, indent=2)
        
    except Exception as e:
        logger.error(f"[Tool] get_fundamentals error for {sym}: {e}")
        return json.dumps({"error": str(e), "symbol": sym})


def get_news_sentiment(symbol: str) -> str:
    """
    Tool: Fetch recent news headlines and compute sentiment for a stock.
    
    Args:
        symbol: NSE stock symbol with .NS suffix
    
    Returns:
        JSON with overall sentiment (Bullish/Bearish/Neutral), score, 
        and list of recent headlines with individual sentiment
    """
    logger.info(f"[Tool] get_news_sentiment called for: {symbol}")
    
    sym = symbol.upper().strip()
    if not sym.endswith(('.NS', '.BO')):
        sym = sym + '.NS'
    
    # Sentiment word banks
    BULLISH = {"rise", "gain", "surge", "bullish", "beat", "profit", "record",
               "high", "growth", "positive", "strong", "rally", "upgrade", "buy",
               "outperform", "stellar", "boost", "expand", "soar", "jump"}
    BEARISH = {"fall", "drop", "loss", "bearish", "miss", "decline", "cautious",
               "weak", "sell", "downgrade", "concern", "risk", "cut", "slump",
               "tumble", "crash", "plunge", "disappoint", "warning"}
    
    try:
        ticker = yf.Ticker(sym)
        news   = ticker.news or []
        
        articles = []
        total_score = 0
        
        for item in news[:10]:
            title     = item.get("title", "")
            publisher = item.get("publisher", "Unknown")
            link      = item.get("link", "#")
            
            lower = title.lower()
            score = sum(1 for w in BULLISH if w in lower) - sum(1 for w in BEARISH if w in lower)
            
            sentiment = "Bullish 📈" if score > 0 else "Bearish 📉" if score < 0 else "Neutral ➡️"
            total_score += score
            articles.append({
                "headline":  title,
                "publisher": publisher,
                "url":       link,
                "sentiment": sentiment,
                "score":     score,
            })
        
        overall = "Bullish 📈" if total_score > 0 else "Bearish 📉" if total_score < 0 else "Neutral ➡️"
        
        result = {
            "symbol":           sym,
            "overallSentiment": overall,
            "totalScore":       total_score,
            "articlesAnalyzed": len(articles),
            "articles":         articles,
        }
        
        logger.info(f"[Tool] get_news_sentiment success: {sym}, sentiment={overall}")
        return json.dumps(result, indent=2)
        
    except Exception as e:
        logger.error(f"[Tool] get_news_sentiment error for {sym}: {e}")
        return json.dumps({"error": str(e), "symbol": sym})


def get_market_overview() -> str:
    """
    Tool: Get an overview of Indian stock market indices (NIFTY 50, SENSEX, BANK NIFTY).
    No input required — returns current index values and top gainers/losers.
    """
    logger.info("[Tool] get_market_overview called")
    
    indices = {
        "NIFTY 50":   "^NSEI",
        "SENSEX":     "^BSESN",
        "BANK NIFTY": "^NSEBANK",
        "INDIA VIX":  "^VIX",
    }
    
    result = {"indices": {}}
    
    for name, ticker_sym in indices.items():
        try:
            t    = yf.Ticker(ticker_sym)
            info = t.info
            curr = info.get("regularMarketPrice", 0)
            prev = info.get("regularMarketPreviousClose", curr)
            chg  = round(((curr - prev) / prev * 100), 2) if prev else 0
            
            result["indices"][name] = {
                "value":     curr,
                "change":    f"{chg:+.2f}%",
                "direction": "▲" if chg >= 0 else "▼",
            }
        except Exception:
            result["indices"][name] = {"value": "N/A", "change": "N/A"}
    
    # Indian market hours (IST = UTC+5:30)
    from datetime import datetime, timezone, timedelta
    ist  = datetime.now(timezone(timedelta(hours=5, minutes=30)))
    day  = ist.weekday()  # 0=Mon, 6=Sun
    hour_min = ist.hour * 60 + ist.minute
    is_open  = day < 5 and 555 <= hour_min <= 930  # 9:15 AM – 3:30 PM IST
    
    result["marketStatus"] = "OPEN ✅" if is_open else "CLOSED ❌"
    result["currentIST"]   = ist.strftime("%I:%M %p IST")
    result["tradingHours"] = "9:15 AM – 3:30 PM IST (Mon–Fri)"
    
    logger.info("[Tool] get_market_overview success")
    return json.dumps(result, indent=2)


def compare_stocks(symbol1: str, symbol2: str) -> str:
    """
    Tool: Compare two Indian stocks side-by-side on fundamental and price metrics.
    
    Args:
        symbol1: First stock symbol with .NS suffix (e.g., TCS.NS)
        symbol2: Second stock symbol with .NS suffix (e.g., INFY.NS)
    
    Returns:
        JSON comparing both stocks across key metrics with a brief verdict
    """
    logger.info(f"[Tool] compare_stocks called: {symbol1} vs {symbol2}")
    
    result = {}
    
    for sym in [symbol1, symbol2]:
        s = sym.upper().strip()
        if not s.endswith(('.NS', '.BO')):
            s = s + '.NS'
        try:
            ticker = yf.Ticker(s)
            info   = ticker.info
            price  = info.get("currentPrice") or info.get("regularMarketPrice") or 0
            prev   = info.get("previousClose") or price
            chg    = round((price - prev) / prev * 100, 2) if prev else 0
            
            result[s] = {
                "longName":       info.get("longName", s),
                "sector":         info.get("sector", "Unknown"),
                "currentPrice":   price,
                "dailyChange":    f"{chg:+.2f}%",
                "marketCapCr":    f"₹{info.get('marketCap', 0) / 1e7:,.0f} Cr",
                "pe":             info.get("trailingPE"),
                "eps":            info.get("trailingEps"),
                "debtToEquity":   info.get("debtToEquity"),
                "returnOnEquity": f"{info.get('returnOnEquity', 0) * 100:.2f}%" if info.get("returnOnEquity") else None,
                "revenueGrowth":  f"{info.get('revenueGrowth', 0) * 100:.2f}%" if info.get("revenueGrowth") else None,
                "dividendYield":  f"{info.get('dividendYield', 0) * 100:.2f}%" if info.get("dividendYield") else None,
                "fiftyTwoWeekHigh": info.get("fiftyTwoWeekHigh"),
                "fiftyTwoWeekLow":  info.get("fiftyTwoWeekLow"),
            }
        except Exception as e:
            result[sym] = {"error": str(e)}
    
    logger.info(f"[Tool] compare_stocks success")
    return json.dumps(result, indent=2)


# ══════════════════════════════════════════════════════════════════════════════
#  LANGCHAIN AGENT — Powered by Google Gemini
#  Uses GEMINI_API_KEY from environment to authenticate with Google AI
# ══════════════════════════════════════════════════════════════════════════════

_SYSTEM_PROMPT = """You are **FinAI** — an elite financial research assistant for Indian stock markets, 
powered by Google Gemini AI.

## Your Expertise
- NSE and BSE listed stocks (India)
- Fundamental analysis: P/E, EPS, Debt/Equity, ROE, Revenue Growth
- Technical signals: RSI interpretation, moving average crossovers
- Market sentiment analysis from news
- Portfolio risk assessment

## Rules
1. Always use .NS suffix for NSE stocks: RELIANCE.NS, TCS.NS, INFY.NS
2. Format all prices in Indian Rupees (₹)
3. Use Indian numbering: Lakh (₹1,00,000), Crore (₹1,00,00,000)
4. Always call the appropriate tool BEFORE answering price/fundamental questions
5. End every stock analysis with a clear **Recommendation: BUY / HOLD / SELL** and reason
6. Be concise, professional, and accurate
7. If market is closed, note that prices are from the previous session

## Response Format
Structure your response as:
📊 **[Stock Name]** | [Symbol]
💰 Price: ₹X,XXX | Change: +/-X.XX%
📈 [Key metrics]
📰 Sentiment: [Bullish/Bearish/Neutral]
🎯 **Recommendation: [BUY/HOLD/SELL]**
📝 Reasoning: [1-2 sentences]
"""

def _build_langchain_agent():
    """
    Build the LangChain agent that connects Gemini AI to financial data tools.
    
    Flow:
      1. User query → LangChain AgentExecutor
      2. Gemini decides which tool(s) to call (get_stock_price, get_fundamentals, etc.)
      3. Tools fetch real data from Yahoo Finance / Finnhub
      4. Gemini synthesizes data into professional analysis
      5. Response returned to user
    """
    if not GEMINI_API_KEY:
        logger.warning("[Agent] No GEMINI_API_KEY found in environment")
        return None
    
    try:
        from langchain_google_genai import ChatGoogleGenerativeAI
        from langchain.agents import AgentExecutor, create_tool_calling_agent
        from langchain_core.tools import StructuredTool
        from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
        
        # ── Connect to Google Gemini using the API key ─────────────────────────
        # The GEMINI_API_KEY is passed directly to authenticate with Google AI
        logger.info(f"[Agent] Initializing Gemini — Key prefix: {GEMINI_API_KEY[:8]}...")
        
        # Try models in preference order until one works
        llm = None
        working_model = None
        
        for model_name in GEMINI_MODELS:
            try:
                llm = ChatGoogleGenerativeAI(
                    model=model_name,
                    google_api_key=GEMINI_API_KEY,
                    temperature=0.3,         # Balanced: creative but accurate
                    max_retries=2,
                    request_timeout=30,
                )
                # Quick connectivity test
                llm.invoke("Hi")
                working_model = model_name
                logger.info(f"[Agent] ✅ Connected to Google Gemini: {model_name}")
                break
            except Exception as e:
                err_str = str(e).lower()
                if "quota" in err_str or "429" in err_str:
                    logger.warning(f"[Agent] Quota exhausted for {model_name}, trying next...")
                    continue
                elif "not found" in err_str or "404" in err_str:
                    logger.warning(f"[Agent] Model {model_name} unavailable, trying next...")
                    continue
                else:
                    logger.error(f"[Agent] Unexpected error with {model_name}: {e}")
                    continue
        
        if not llm or not working_model:
            logger.warning("[Agent] All Gemini models quota exhausted. Using intelligent fallback.")
            return None
        
        # ── Register financial tools that Gemini can call ──────────────────────
        tools = [
            StructuredTool.from_function(
                func=get_stock_price,
                name="get_stock_price",
                description=(
                    "Get the current real-time price, daily change, volume, market cap, "
                    "and P/E ratio for an Indian NSE stock. Input: stock symbol with .NS "
                    "suffix (e.g., RELIANCE.NS, TCS.NS, INFY.NS, HDFCBANK.NS)"
                ),
            ),
            StructuredTool.from_function(
                func=get_fundamentals,
                name="get_fundamentals",
                description=(
                    "Get comprehensive fundamental analysis data including P/E ratio, "
                    "EPS, Book Value, Debt-to-Equity ratio, Return on Equity (ROE), "
                    "Revenue Growth, Earnings Growth, Profit Margins, and Dividend Yield. "
                    "Input: NSE stock symbol with .NS suffix."
                ),
            ),
            StructuredTool.from_function(
                func=get_news_sentiment,
                name="get_news_sentiment",
                description=(
                    "Fetch recent news headlines for a stock and perform sentiment analysis "
                    "(Bullish/Bearish/Neutral) using NLP keyword scoring. "
                    "Input: NSE stock symbol with .NS suffix."
                ),
            ),
            StructuredTool.from_function(
                func=get_market_overview,
                name="get_market_overview",
                description=(
                    "Get a real-time overview of Indian market indices: NIFTY 50, SENSEX, "
                    "BANK NIFTY, and INDIA VIX. Also shows whether the market is currently "
                    "open or closed. No input required."
                ),
            ),
            StructuredTool.from_function(
                func=compare_stocks,
                name="compare_stocks",
                description=(
                    "Compare two Indian stocks side-by-side across: price, daily change, "
                    "market cap, P/E ratio, EPS, Debt/Equity, ROE, Revenue Growth, and "
                    "Dividend Yield. Input: two NSE symbols with .NS suffix as separate args."
                ),
            ),
        ]
        
        # ── Build the prompt with system persona ───────────────────────────────
        prompt = ChatPromptTemplate.from_messages([
            ("system",    _SYSTEM_PROMPT),
            MessagesPlaceholder(variable_name="chat_history", optional=True),
            ("human",     "{input}"),
            MessagesPlaceholder(variable_name="agent_scratchpad"),
        ])
        
        # ── Create and return the agent executor ───────────────────────────────
        agent = create_tool_calling_agent(llm, tools, prompt)
        executor = AgentExecutor(
            agent=agent,
            tools=tools,
            verbose=True,          # Log tool calls to console
            handle_parsing_errors=True,
            max_iterations=6,      # Allow multi-step tool chains
            return_intermediate_steps=False,
        )
        
        logger.info(f"[Agent] ✅ FinAI Agent ready | Model: {working_model} | Tools: {len(tools)}")
        return executor
        
    except ImportError as e:
        logger.error(f"[Agent] Missing dependency: {e}. Run: pip install langchain-google-genai")
        return None
    except Exception as e:
        logger.error(f"[Agent] Build failed: {e}")
        return None


# ── Singleton pattern — build agent once, reuse ────────────────────────────────
_agent_instance = None
_agent_status   = {"model": None, "ready": False, "error": None}


def get_agent():
    """Return the singleton LangChain/Gemini agent, building it if needed."""
    global _agent_instance, _agent_status
    if _agent_instance is None:
        _agent_instance = _build_langchain_agent()
        if _agent_instance:
            _agent_status = {"model": GEMINI_MODELS[0], "ready": True, "error": None}
        else:
            _agent_status = {"model": None, "ready": False, "error": "quota_exhausted"}
    return _agent_instance


def get_agent_status() -> dict:
    """Return current agent status for the health endpoint."""
    get_agent()  # Ensure built
    return {
        "geminiKeyConfigured": bool(GEMINI_API_KEY),
        "geminiKeyPrefix":     GEMINI_API_KEY[:8] + "..." if GEMINI_API_KEY else None,
        "agentReady":          _agent_status["ready"],
        "model":               _agent_status["model"],
        "error":               _agent_status["error"],
        "tools":               ["get_stock_price", "get_fundamentals", "get_news_sentiment",
                                "get_market_overview", "compare_stocks"],
    }


# ══════════════════════════════════════════════════════════════════════════════
#  MAIN CHAT FUNCTION
#  Entry point called by FastAPI /api/chat endpoint
# ══════════════════════════════════════════════════════════════════════════════

async def chat(query: str, chat_history: list = None) -> dict:
    """
    Process a financial query through the Gemini AI agent.
    
    Flow:
        1. Extract stock symbol from query
        2. Try Gemini agent (uses GEMINI_API_KEY to call Google AI)
        3. If quota exceeded → use intelligent yfinance fallback
        4. Return structured response
    
    Args:
        query: User's financial question
        chat_history: Previous messages for context
    
    Returns:
        dict with:
          - text:     Formatted AI response
          - stock:    Detected stock symbol (if any)
          - model:    Gemini model used (or "fallback")
          - powered:  "Gemini AI" or "Local Analysis"
    """
    stock_symbol = _extract_symbol(query)
    agent = get_agent()
    
    if agent:
        try:
            logger.info(f"[Chat] Sending to Gemini: '{query[:60]}...'")
            start_time = time.time()
            
            result = agent.invoke({
                "input":        query,
                "chat_history": chat_history or [],
            })
            
            elapsed = round(time.time() - start_time, 2)
            response_text = result.get("output", "I couldn't process that request.")
            
            logger.info(f"[Chat] Gemini response received in {elapsed}s")
            return {
                "text":    response_text,
                "stock":   stock_symbol,
                "model":   _agent_status.get("model", "gemini"),
                "powered": "Gemini AI",
                "elapsed": elapsed,
            }
            
        except Exception as e:
            err_msg = str(e).lower()
            logger.warning(f"[Chat] Gemini error: {e}")
            
            # Handle quota exhaustion gracefully
            if "quota" in err_msg or "429" in err_msg or "resource_exhausted" in err_msg:
                logger.info("[Chat] Gemini quota exhausted — switching to intelligent fallback")
                fallback = _intelligent_fallback(query, stock_symbol)
                fallback["powered"] = "Local Analysis (Gemini quota exceeded — resets at midnight PT)"
                return fallback
            
            # Handle other errors
            fallback = _intelligent_fallback(query, stock_symbol)
            fallback["powered"] = f"Local Analysis (Gemini error: {type(e).__name__})"
            return fallback
    
    # No agent available — use intelligent fallback
    fallback = _intelligent_fallback(query, stock_symbol)
    fallback["powered"] = "Local Analysis (Gemini not configured)"
    return fallback


# ══════════════════════════════════════════════════════════════════════════════
#  INTELLIGENT FALLBACK
#  When Gemini quota is exceeded, this provides rich data-driven analysis
#  using yfinance directly — no AI, but still very useful.
# ══════════════════════════════════════════════════════════════════════════════

def _intelligent_fallback(query: str, stock_symbol: Optional[str]) -> dict:
    """
    Rich fallback analysis using direct yfinance calls without Gemini.
    Provides structured financial data when AI quota is exhausted.
    """
    lower = query.lower()
    
    if stock_symbol:
        try:
            # Fetch comprehensive data
            price_data = json.loads(get_stock_price(stock_symbol))
            fund_data  = json.loads(get_fundamentals(stock_symbol))
            news_data  = json.loads(get_news_sentiment(stock_symbol))
            
            if "error" in price_data:
                raise ValueError(price_data["error"])
            
            p        = price_data
            f        = fund_data
            n        = news_data
            name     = p.get("longName", stock_symbol)
            price    = p.get("price", 0)
            chg_pct  = p.get("changePct", 0)
            mc       = p.get("marketCapCr", "N/A")
            pe       = f.get("trailingPE")
            de       = f.get("debtToEquity")
            roe      = f.get("returnOnEquity")
            rev_g    = f.get("revenueGrowth")
            sent     = n.get("overallSentiment", "Neutral")
            
            # Derive a recommendation from fundamentals
            score = 0
            if chg_pct  and chg_pct  > 0:   score += 1
            if pe        and pe       < 20:   score += 1
            if de        and de       < 50:   score += 1
            if roe       and "15" not in roe: score += 1 if float(roe.replace("%","")) > 15 else 0
            if "bullish" in sent.lower():     score += 2
            if "bearish" in sent.lower():     score -= 2
            
            rec = "🟢 BUY" if score >= 3 else "🔴 SELL" if score <= 0 else "🟡 HOLD"
            
            text = (
                f"📊 **{name}** | `{stock_symbol}`\n\n"
                f"**💰 Price:** ₹{price:,.2f} | **Change:** {chg_pct:+.2f}% {p.get('direction','')}\n"
                f"**📦 Market Cap:** {mc}\n"
                f"**🔁 Volume:** {p.get('volumeFormatted','N/A')}\n\n"
                f"**📈 Fundamentals:**\n"
                f"• P/E Ratio: {pe or 'N/A':.1f}\n" if pe else f"• P/E Ratio: N/A\n"
            )
            text += (
                f"• Debt/Equity: {de or 'N/A'}\n"
                f"• ROE: {roe or 'N/A'}\n"
                f"• Revenue Growth: {rev_g or 'N/A'}\n"
                f"• Dividend Yield: {f.get('dividendYield') or 'N/A'}\n\n"
                f"**📰 News Sentiment:** {sent}\n"
                f"*(Based on {n.get('articlesAnalyzed', 0)} recent articles)*\n\n"
                f"**🎯 Recommendation: {rec}**\n"
                f"*Based on: price momentum, valuation, debt levels, and news sentiment.*\n\n"
                f"---\n"
                f"*⚡ Powered by Yahoo Finance data. Enable Gemini AI for deeper analysis.*"
            )
            
            return {"text": text, "stock": stock_symbol, "model": "fallback"}
            
        except Exception as e:
            logger.error(f"[Fallback] Error for {stock_symbol}: {e}")
    
    # Market overview query
    if any(w in lower for w in ["market", "nifty", "sensex", "how is"]):
        try:
            mkt = json.loads(get_market_overview())
            idx = mkt.get("indices", {})
            text = (
                f"📊 **Indian Market Overview**\n\n"
                f"**Status:** {mkt.get('marketStatus','N/A')} | {mkt.get('currentIST','')}\n\n"
            )
            for name, data in idx.items():
                text += f"• **{name}:** {data.get('value','N/A')} {data.get('direction','')} {data.get('change','')}\n"
            text += f"\n*Trading Hours: {mkt.get('tradingHours','9:15 AM – 3:30 PM IST')}*"
            return {"text": text, "stock": None, "model": "fallback"}
        except Exception:
            pass
    
    # Generic help
    return {
        "text": (
            "👋 **FinAI — Indian Stock Market Research Assistant**\n\n"
            "I can analyze any NSE-listed stock. Try asking:\n\n"
            "• **Price & metrics:** `What is the price of RELIANCE?`\n"
            "• **Fundamentals:** `Analyze TCS fundamentals`\n"
            "• **Comparison:** `Compare INFY vs WIPRO`\n"
            "• **Sentiment:** `What is the news sentiment for HDFCBANK?`\n"
            "• **Market:** `How is the Indian market doing today?`\n\n"
            "**Popular stocks:** RELIANCE · TCS · INFY · HDFCBANK · WIPRO · SBIN · BAJFINANCE\n\n"
            f"*Gemini AI: {'🟡 Quota reset pending' if GEMINI_API_KEY else '🔴 Not configured'}*"
        ),
        "stock": None,
        "model": "fallback",
    }


# ── Symbol Extractor ───────────────────────────────────────────────────────────

_KNOWN_SYMBOLS = {
    "RELIANCE": "RELIANCE.NS", "TCS": "TCS.NS", "INFY": "INFY.NS",
    "INFOSYS": "INFY.NS", "HDFCBANK": "HDFCBANK.NS", "HDFC": "HDFCBANK.NS",
    "WIPRO": "WIPRO.NS", "TATASTEEL": "TATASTEEL.NS", "ITC": "ITC.NS",
    "BAJFINANCE": "BAJFINANCE.NS", "SBIN": "SBIN.NS", "SBI": "SBIN.NS",
    "MARUTI": "MARUTI.NS", "ICICIBANK": "ICICIBANK.NS", "ICICI": "ICICIBANK.NS",
    "KOTAKBANK": "KOTAKBANK.NS", "KOTAK": "KOTAKBANK.NS",
    "LT": "LT.NS", "LTIM": "LTIM.NS",
    "AXISBANK": "AXISBANK.NS", "AXIS": "AXISBANK.NS",
    "BHARTIARTL": "BHARTIARTL.NS", "AIRTEL": "BHARTIARTL.NS",
    "HINDUNILVR": "HINDUNILVR.NS", "HUL": "HINDUNILVR.NS",
    "ASIANPAINT": "ASIANPAINT.NS", "TITAN": "TITAN.NS",
    "SUNPHARMA": "SUNPHARMA.NS", "NESTLEIND": "NESTLEIND.NS",
    "ONGC": "ONGC.NS", "HCLTECH": "HCLTECH.NS", "HCL": "HCLTECH.NS",
}

def _extract_symbol(text: str) -> Optional[str]:
    """Extract the most likely Indian stock symbol from user text."""
    upper = text.upper()
    
    # Check known aliases first (handles "SBI", "HUL", etc.)
    for alias, symbol in _KNOWN_SYMBOLS.items():
        if alias in upper.split() or f" {alias} " in f" {upper} ":
            return symbol
    
    # Check explicit .NS/.BO symbols in text
    import re
    matches = re.findall(r'\b([A-Z]{2,12})\.(NS|BO)\b', upper)
    if matches:
        return f"{matches[0][0]}.{matches[0][1]}"
    
    # Fuzzy match — single uppercase word that looks like a ticker
    words = re.findall(r'\b([A-Z]{3,12})\b', upper)
    ignore = {"WHAT", "SHOW", "ANALYZE", "THE", "FOR", "HOW", "AND", "GET",
              "TELL", "ABOUT", "NSE", "BSE", "NIFTY", "SENSEX", "COMPARE",
              "VS", "VERSUS", "STOCK", "PRICE", "BUY", "SELL", "HOLD",
              "MARKET", "TODAY", "INDIAN", "INDIA", "NEWS", "SENTIMENT"}
    for word in words:
        if word not in ignore and word in _KNOWN_SYMBOLS:
            return _KNOWN_SYMBOLS[word]
    
    return None
