import os
import sys
import asyncio
import time
import datetime

import streamlit as st
import yfinance as yf
import pandas as pd
import plotly.graph_objects as go
import plotly.express as px
import requests
import sqlite3
import json
from nltk.sentiment.vader import SentimentIntensityAnalyzer
import nltk

# ── Windows asyncio fix ───────────────────────────────────────────────────────
if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

# ── NLTK setup ────────────────────────────────────────────────────────────────
try:
    nltk.data.find('sentiment/vader_lexicon')
except LookupError:
    nltk.download('vader_lexicon', quiet=True)
sia = SentimentIntensityAnalyzer()

# ── Config ────────────────────────────────────────────────────────────────────
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
FINNHUB_KEY    = "d8hvdl1r01qgevbk5370"
DB_PATH        = os.path.join(os.path.dirname(__file__), "track_a.db")

# ── SQLite Watchlist ──────────────────────────────────────────────────────────
def init_db():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS watchlist (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            symbol TEXT NOT NULL UNIQUE,
            added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()

def get_watchlist():
    conn = sqlite3.connect(DB_PATH)
    rows = conn.execute("SELECT symbol FROM watchlist ORDER BY added_at DESC").fetchall()
    conn.close()
    return [r[0] for r in rows]

def add_to_watchlist(symbol):
    conn = sqlite3.connect(DB_PATH)
    conn.execute("INSERT OR IGNORE INTO watchlist (symbol) VALUES (?)", (symbol,))
    conn.commit()
    conn.close()

def remove_from_watchlist(symbol):
    conn = sqlite3.connect(DB_PATH)
    conn.execute("DELETE FROM watchlist WHERE symbol = ?", (symbol,))
    conn.commit()
    conn.close()

init_db()

# ── LangChain Agent ───────────────────────────────────────────────────────────
@st.cache_resource
def load_agent():
    if not GEMINI_API_KEY:
        return None
    try:
        from langchain_google_genai import ChatGoogleGenerativeAI
        from langchain.agents import AgentExecutor, create_tool_calling_agent
        from langchain_core.tools import StructuredTool
        from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder

        llm = ChatGoogleGenerativeAI(
            model="gemini-2.0-flash",
            google_api_key=GEMINI_API_KEY,
            temperature=0.3,
        )

        def stock_price(symbol: str) -> str:
            """Get current stock price and key metrics. Use .NS suffix (e.g. RELIANCE.NS)"""
            try:
                t = yf.Ticker(symbol)
                info = t.info
                price = info.get("currentPrice", info.get("regularMarketPrice", 0))
                prev  = info.get("previousClose", price)
                chg   = ((price - prev) / prev * 100) if prev else 0
                return json.dumps({
                    "symbol": symbol, "price": price, "change_pct": round(chg, 2),
                    "pe": info.get("trailingPE"), "sector": info.get("sector", "Unknown"),
                    "marketCap": info.get("marketCap"), "longName": info.get("longName", symbol),
                })
            except Exception as e:
                return f"Error: {e}"

        def fundamentals(symbol: str) -> str:
            """Get detailed fundamentals: P/E, EPS, debt/equity, ROE, revenue growth."""
            try:
                t = yf.Ticker(symbol)
                i = t.info
                return json.dumps({
                    "pe": i.get("trailingPE"), "eps": i.get("trailingEps"),
                    "debtToEquity": i.get("debtToEquity"),
                    "returnOnEquity": i.get("returnOnEquity"),
                    "revenueGrowth": i.get("revenueGrowth"),
                    "bookValue": i.get("bookValue"),
                    "dividendYield": i.get("dividendYield"),
                    "marketCap": i.get("marketCap"),
                })
            except Exception as e:
                return f"Error: {e}"

        def news_sentiment(symbol: str) -> str:
            """Get recent news and VADER sentiment for a stock."""
            try:
                ticker_plain = symbol.replace(".NS", "").replace(".BO", "")
                now  = int(time.time())
                frm  = datetime.datetime.fromtimestamp(now - 7*86400).strftime('%Y-%m-%d')
                to   = datetime.datetime.fromtimestamp(now).strftime('%Y-%m-%d')
                url  = f"https://finnhub.io/api/v1/company-news?symbol=NSE:{ticker_plain}&from={frm}&to={to}&token={FINNHUB_KEY}"
                resp = requests.get(url, timeout=6)
                items = resp.json()[:5] if resp.status_code == 200 else []
                results = []
                for it in items:
                    score = sia.polarity_scores(it.get("headline","") + " " + it.get("summary",""))["compound"]
                    label = "Positive" if score > 0.05 else "Negative" if score < -0.05 else "Neutral"
                    results.append({"headline": it.get("headline",""), "sentiment": label, "score": round(score, 3)})
                overall = "Bullish" if sum(r["score"] for r in results) > 0 else "Bearish"
                return json.dumps({"symbol": symbol, "overall": overall, "articles": results})
            except Exception as e:
                return f"Error: {e}"

        tools = [
            StructuredTool.from_function(func=stock_price,    name="stock_price",    description="Get current stock price and metrics for an Indian stock (use .NS suffix)"),
            StructuredTool.from_function(func=fundamentals,   name="fundamentals",   description="Get fundamental analysis metrics like P/E, EPS, debt, ROE for a stock"),
            StructuredTool.from_function(func=news_sentiment, name="news_sentiment", description="Get recent news and sentiment analysis for a stock"),
        ]

        prompt = ChatPromptTemplate.from_messages([
            ("system", """You are a professional Indian stock market research assistant.
Specialise in NSE/BSE stocks. Always use .NS suffix for NSE stocks.
Format currency as ₹ (Indian Rupees). Use Indian numbering (Lakh, Crore).
Be concise, accurate, and professional. End with a BUY / HOLD / SELL recommendation and brief reasoning."""),
            MessagesPlaceholder("chat_history", optional=True),
            ("human", "{input}"),
            MessagesPlaceholder("agent_scratchpad"),
        ])

        agent = create_tool_calling_agent(llm, tools, prompt)
        return AgentExecutor(agent=agent, tools=tools, verbose=False,
                             handle_parsing_errors=True, max_iterations=4)
    except Exception as e:
        st.warning(f"Agent load failed: {e}")
        return None

# ── Page config ───────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="Trade Predictor — Financial Research Assistant",
    layout="wide",
    page_icon="📈",
    initial_sidebar_state="expanded"
)

# ── Custom CSS ────────────────────────────────────────────────────────────────
st.markdown("""
<style>
[data-testid="stSidebar"] { background: linear-gradient(180deg, #0B0F1A 0%, #111827 100%); }
.metric-card { background: rgba(17,24,39,0.6); border: 1px solid rgba(255,255,255,0.08);
               border-radius: 12px; padding: 16px; text-align: center; }
.positive { color: #22C55E; } .negative { color: #EF4444; }
h1, h2, h3 { font-family: 'Segoe UI', sans-serif; }
</style>
""", unsafe_allow_html=True)

# ── Sidebar ───────────────────────────────────────────────────────────────────
with st.sidebar:
    st.markdown("## 📈 Trade Predictor")
    st.markdown("*AI-Powered Financial Research*")
    st.divider()

    NSE_STOCKS = [
        "RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS", "WIPRO.NS",
        "TATASTEEL.NS", "ITC.NS", "BAJFINANCE.NS", "SBIN.NS", "MARUTI.NS",
        "ICICIBANK.NS", "KOTAKBANK.NS", "BHARTIARTL.NS", "LT.NS", "AXISBANK.NS",
    ]
    symbol      = st.selectbox("📊 Select NSE Stock", NSE_STOCKS, index=0)
    time_period = st.selectbox("⏱ Time Period", ["1mo", "3mo", "6mo", "1y", "5y"], index=1)

    st.divider()
    st.markdown("**🔖 Watchlist**")
    watchlist = get_watchlist()
    if watchlist:
        for ws in watchlist:
            c1, c2 = st.columns([3, 1])
            c1.write(f"• {ws}")
            if c2.button("✕", key=f"rm_{ws}"):
                remove_from_watchlist(ws)
                st.rerun()
    else:
        st.caption("No stocks watchlisted yet.")
    if st.button("➕ Add Current to Watchlist"):
        add_to_watchlist(symbol)
        st.success(f"Added {symbol} to watchlist!")
        st.rerun()

# ── Data Fetching ─────────────────────────────────────────────────────────────
@st.cache_data(ttl=300)
def get_stock_data(sym, period):
    ticker = yf.Ticker(sym)
    hist   = ticker.history(period=period)
    info   = ticker.info
    return hist, info

@st.cache_data(ttl=600)
def get_news(sym):
    ticker_plain = sym.replace(".NS", "").replace(".BO", "")
    now  = int(time.time())
    frm  = datetime.datetime.fromtimestamp(now - 7*86400).strftime('%Y-%m-%d')
    to   = datetime.datetime.fromtimestamp(now).strftime('%Y-%m-%d')
    url  = f"https://finnhub.io/api/v1/company-news?symbol=NSE:{ticker_plain}&from={frm}&to={to}&token={FINNHUB_KEY}"
    try:
        resp = requests.get(url, timeout=6)
        if resp.status_code == 200:
            return resp.json()[:10]
    except Exception:
        pass
    return []

def get_sentiment(text):
    score = sia.polarity_scores(text)['compound']
    if score >= 0.05:  return "Positive", "🟢", score
    if score <= -0.05: return "Negative", "🔴", score
    return "Neutral", "⚪", score

# ── Main Area ─────────────────────────────────────────────────────────────────
st.title("📈 Trade Predictor — Financial Research Assistant")
st.caption("Powered by Gemini AI · Yahoo Finance · Finnhub · VADER Sentiment")

with st.spinner(f"Fetching data for {symbol}…"):
    hist_data, stock_info = get_stock_data(symbol, time_period)

if hist_data.empty:
    st.error(f"No data found for {symbol}. Please try another symbol.")
    st.stop()

# ── Section 1: Company Overview ───────────────────────────────────────────────
st.header("🏢 Company Overview")
current_price = hist_data['Close'].iloc[-1]
prev_price    = hist_data['Close'].iloc[-2] if len(hist_data) > 1 else current_price
price_change  = current_price - prev_price
pct_change    = (price_change / prev_price) * 100 if prev_price else 0

col1, col2, col3, col4, col5 = st.columns(5)
col1.metric("Current Price",  f"₹{current_price:.2f}", f"{price_change:+.2f} ({pct_change:+.2f}%)")
col2.metric("Market Cap",     f"₹{stock_info.get('marketCap', 0)/1e7:,.0f} Cr" if stock_info.get('marketCap') else "N/A")
col3.metric("P/E Ratio",      f"{stock_info.get('trailingPE', 'N/A'):.1f}" if isinstance(stock_info.get('trailingPE'), float) else "N/A")
col4.metric("52W High",       f"₹{stock_info.get('fiftyTwoWeekHigh', 'N/A')}")
col5.metric("52W Low",        f"₹{stock_info.get('fiftyTwoWeekLow', 'N/A')}")

# ── Section 2: Technical Indicators ──────────────────────────────────────────
st.divider()
st.header("📊 Technical Analysis")

# Moving averages + RSI
hist_data = hist_data.copy()
hist_data['SMA_20'] = hist_data['Close'].rolling(window=20).mean()
hist_data['SMA_50'] = hist_data['Close'].rolling(window=50).mean()
hist_data['EMA_12'] = hist_data['Close'].ewm(span=12, adjust=False).mean()

# RSI
delta  = hist_data['Close'].diff()
gain   = (delta.where(delta > 0, 0)).rolling(window=14).mean()
loss   = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
rs     = gain / loss
hist_data['RSI'] = 100 - (100 / (1 + rs))

tab1, tab2, tab3 = st.tabs(["📈 Price Chart", "📉 RSI", "🕯️ Candlestick"])

with tab1:
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=hist_data.index, y=hist_data['Close'], name='Price',
                             line=dict(color='#3B82F6', width=2), fill='tozeroy',
                             fillcolor='rgba(59,130,246,0.08)'))
    fig.add_trace(go.Scatter(x=hist_data.index, y=hist_data['SMA_20'], name='SMA 20',
                             line=dict(color='#F59E0B', width=1.5, dash='dot')))
    fig.add_trace(go.Scatter(x=hist_data.index, y=hist_data['SMA_50'], name='SMA 50',
                             line=dict(color='#8B5CF6', width=1.5, dash='dot')))
    fig.update_layout(template='plotly_dark', xaxis_rangeslider_visible=False,
                      height=400, margin=dict(l=0, r=0, t=20, b=0),
                      paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(0,0,0,0)')
    st.plotly_chart(fig, use_container_width=True)

with tab2:
    fig_rsi = go.Figure()
    fig_rsi.add_trace(go.Scatter(x=hist_data.index, y=hist_data['RSI'], name='RSI(14)',
                                 line=dict(color='#2DD4BF', width=2)))
    fig_rsi.add_hline(y=70, line_color='#EF4444', line_dash='dash', annotation_text='Overbought')
    fig_rsi.add_hline(y=30, line_color='#22C55E', line_dash='dash', annotation_text='Oversold')
    fig_rsi.update_layout(template='plotly_dark', height=300, margin=dict(l=0, r=0, t=20, b=0),
                          yaxis=dict(range=[0, 100]),
                          paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(0,0,0,0)')
    st.plotly_chart(fig_rsi, use_container_width=True)
    latest_rsi = hist_data['RSI'].dropna().iloc[-1]
    rsi_signal = "🔴 Overbought" if latest_rsi > 70 else "🟢 Oversold" if latest_rsi < 30 else "⚪ Neutral"
    st.info(f"**RSI(14): {latest_rsi:.1f}** — {rsi_signal}")

with tab3:
    fig_c = go.Figure(data=[go.Candlestick(
        x=hist_data.index, open=hist_data['Open'], high=hist_data['High'],
        low=hist_data['Low'], close=hist_data['Close'],
        increasing_line_color='#22C55E', decreasing_line_color='#EF4444'
    )])
    fig_c.update_layout(template='plotly_dark', xaxis_rangeslider_visible=False,
                        height=400, margin=dict(l=0, r=0, t=20, b=0),
                        paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(0,0,0,0)')
    st.plotly_chart(fig_c, use_container_width=True)

# ── Section 3: Fundamental Analysis ──────────────────────────────────────────
st.divider()
st.header("🏦 Fundamental Analysis")
fc1, fc2, fc3, fc4 = st.columns(4)
fc1.metric("EPS (TTM)",      f"₹{stock_info.get('trailingEps', 'N/A'):.2f}" if isinstance(stock_info.get('trailingEps'), float) else "N/A")
fc2.metric("Debt/Equity",    f"{stock_info.get('debtToEquity', 'N/A'):.2f}"  if isinstance(stock_info.get('debtToEquity'), float) else "N/A")
fc3.metric("ROE",            f"{stock_info.get('returnOnEquity', 0)*100:.1f}%" if isinstance(stock_info.get('returnOnEquity'), float) else "N/A")
fc4.metric("Revenue Growth", f"{stock_info.get('revenueGrowth', 0)*100:.1f}%" if isinstance(stock_info.get('revenueGrowth'), float) else "N/A")

# ── Section 4: Sector Comparison ─────────────────────────────────────────────
st.divider()
st.header("🏭 Sector Comparison")
sector = stock_info.get("sector", "Unknown")
SECTOR_PEERS = {
    "Technology":         [("TCS.NS", "TCS"), ("INFY.NS", "Infosys"), ("WIPRO.NS", "Wipro"), ("HCLTECH.NS", "HCL Tech")],
    "Financial Services": [("HDFCBANK.NS", "HDFC Bank"), ("ICICIBANK.NS", "ICICI"), ("SBIN.NS", "SBI"), ("KOTAKBANK.NS", "Kotak")],
    "Energy":             [("RELIANCE.NS", "Reliance"), ("ONGC.NS", "ONGC"), ("IOC.NS", "IOC")],
    "Basic Materials":    [("TATASTEEL.NS", "Tata Steel"), ("JSWSTEEL.NS", "JSW Steel"), ("HINDALCO.NS", "Hindalco")],
    "Consumer Goods":     [("ITC.NS", "ITC"), ("HINDUNILVR.NS", "HUL"), ("NESTLEIND.NS", "Nestle")],
    "Auto":               [("MARUTI.NS", "Maruti"), ("M&M.NS", "M&M"), ("TATAMOTORS.NS", "Tata Motors")],
}
peers = SECTOR_PEERS.get(sector, [])
if peers:
    with st.spinner("Loading sector peers…"):
        peer_data = []
        for sym, name in peers[:4]:
            try:
                t = yf.Ticker(sym)
                i = t.info
                price = i.get("currentPrice", i.get("regularMarketPrice", 0))
                prev  = i.get("previousClose", price)
                chg   = ((price - prev) / prev * 100) if prev else 0
                peer_data.append({
                    "Company": name, "Symbol": sym.replace(".NS",""),
                    "Price (₹)": f"₹{price:,.2f}", "P/E": f"{i.get('trailingPE', 'N/A'):.1f}" if isinstance(i.get('trailingPE'), float) else "N/A",
                    "Change %": f"{chg:+.2f}%",
                })
            except Exception:
                pass
    if peer_data:
        st.dataframe(pd.DataFrame(peer_data), use_container_width=True, hide_index=True)
    else:
        st.info("Sector peers unavailable.")
else:
    st.info(f"Sector: **{sector}** — No peers mapped for this sector.")

# ── Section 5: News & Sentiment ───────────────────────────────────────────────
st.divider()
st.header("📰 News & Sentiment Analysis")
news_items = get_news(symbol)

if news_items:
    sentiments = []
    for item in news_items:
        text = f"{item.get('headline','')} {item.get('summary','')}"
        label, icon, score = get_sentiment(text)
        sentiments.append(score)
        with st.container():
            col_icon, col_text = st.columns([1, 12])
            col_icon.markdown(f"## {icon}")
            col_text.markdown(f"**[{item.get('headline','No headline')}]({item.get('url','#')})**")
            col_text.caption(f"🏢 {item.get('source','Unknown')} · 🎭 Sentiment: **{label}** (score: {score:.2f})")
            st.divider()

    avg_score = sum(sentiments) / len(sentiments) if sentiments else 0
    overall   = "🟢 Bullish" if avg_score > 0.05 else "🔴 Bearish" if avg_score < -0.05 else "⚪ Neutral"
    st.info(f"**Overall Market Sentiment for {symbol}: {overall}** (avg score: {avg_score:.3f})")
else:
    st.info("No recent news found. API limit may have been reached.")

# ── Section 6: AI Assistant (LangChain + Gemini) ─────────────────────────────
st.divider()
st.header("🤖 AI Research Assistant")
st.caption("Powered by Google Gemini · LangChain")

agent = load_agent()

if agent:
    # Chat history
    if "messages" not in st.session_state:
        st.session_state.messages = [{
            "role": "assistant",
            "content": f"Hello! I'm your Gemini-powered financial research assistant. I'm currently showing data for **{symbol}**. Ask me anything about this or any other Indian stock!"
        }]

    for msg in st.session_state.messages:
        with st.chat_message(msg["role"]):
            st.markdown(msg["content"])

    SUGGESTIONS = [
        f"Analyze {symbol.replace('.NS','')} fundamentals",
        f"What is the sentiment for {symbol.replace('.NS','')}?",
        "Compare TCS vs INFY",
        "Should I buy RELIANCE now?",
        "What is the NIFTY outlook?",
    ]
    st.markdown("**💡 Suggestions:**")
    cols = st.columns(len(SUGGESTIONS))
    for i, sug in enumerate(SUGGESTIONS):
        if cols[i].button(sug, key=f"sug_{i}"):
            st.session_state.pending_query = sug
            st.rerun()

    user_input = st.chat_input("Ask about any Indian stock or market trend…")
    if "pending_query" in st.session_state:
        user_input = st.session_state.pop("pending_query")

    if user_input:
        st.session_state.messages.append({"role": "user", "content": user_input})
        with st.chat_message("user"):
            st.markdown(user_input)

        with st.chat_message("assistant"):
            with st.spinner("Gemini is thinking…"):
                try:
                    result = agent.invoke({"input": user_input, "chat_history": []})
                    response = result.get("output", "I couldn't process that request.")
                except Exception as e:
                    response = f"⚠️ Agent error: {e}. Please rephrase your question."
            st.markdown(response)
            st.session_state.messages.append({"role": "assistant", "content": response})
else:
    st.warning("⚠️ Gemini agent not loaded. Set GEMINI_API_KEY in environment variables.")
    user_query = st.text_input("Ask a basic question about the selected stock:")
    if user_query:
        q = user_query.lower()
        if "price"  in q: st.success(f"Current price of {symbol}: ₹{current_price:.2f}")
        elif "p/e"  in q: st.success(f"P/E ratio: {stock_info.get('trailingPE', 'N/A')}")
        elif "cap"  in q: st.success(f"Market Cap: ₹{stock_info.get('marketCap', 0)/1e7:,.0f} Cr")
        elif "rsi"  in q: st.success(f"RSI(14): {hist_data['RSI'].dropna().iloc[-1]:.1f}")
        else: st.warning("I can answer: price, P/E, market cap, RSI for the selected stock.")
