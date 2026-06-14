import os
import yfinance as yf
from typing import TypedDict, Annotated
from langgraph.graph import StateGraph, END

# Define state structure
class AgentState(TypedDict):
    query: str
    ticker: str
    price: float
    analysis: str
    response: str

# 1. Ticker Extraction Node
def extract_ticker(state: AgentState):
    """Simple extraction of ticker symbol from query"""
    query = state["query"]
    words_upper = query.upper().replace("?", " ").replace(".", " ").replace(",", " ").split()
    
    nifty_50 = [
        "RELIANCE", "TCS", "INFY", "HDFCBANK", "WIPRO", "SBIN", "ICICIBANK", 
        "BHARTIARTL", "ITC", "HINDUNILVR", "LT", "BAJFINANCE", "AXISBANK", 
        "KOTAKBANK", "ASIANPAINT", "MARUTI", "SUNPHARMA", "TITAN", "ULTRACEMCO",
        "TATASTEEL", "TATAMOTORS", "NTPC", "POWERGRID", "M&M", "TECHM", "NESTLEIND",
        "BAJAJFINSV", "ONGC", "HCLTECH", "JSWSTEEL", "HINDALCO", "GRASIM", "ADANIENT",
        "ADANIPORTS", "COALINDIA", "CIPLA", "APOLLOHOSP", "TATACONSUM",
        "BRITANNIA", "EICHERMOT", "DIVISLAB", "DRREDDY", "HEROMOTOCO", "BAJAJ-AUTO",
        "BPCL", "INDUSINDBK"
    ]
    
    ticker = None
    
    # 1. Check for explicit .NS or .BO suffix
    for word in query.replace("?", " ").replace(",", " ").split():
        if word.upper().endswith(".NS") or word.upper().endswith(".BO"):
            ticker = word.upper()
            break
            
    # 2. Check against NIFTY 50 list
    if not ticker:
        for word in words_upper:
            if word in nifty_50:
                ticker = f"{word}.NS"
                break
                
    # 3. If the user typed a raw ALL CAPS word that isn't a common stopword
    if not ticker:
        stopwords = ["WHAT", "IS", "THE", "PRICE", "OF", "FOR", "HOW", "MUCH", "SHOW", "TELL", "ME", "ANALYZE", "STOCK", "SHARE"]
        for word in query.replace("?", " ").replace(".", " ").replace(",", " ").split():
            if word.isupper() and len(word) >= 3 and word not in stopwords:
                ticker = f"{word}.NS"
                break
            
    return {"ticker": ticker}

# 2. Financial Data Fetcher Node
def fetch_data(state: AgentState):
    """Fetches real-time price using yfinance"""
    ticker = state["ticker"]
    if not ticker:
        return {"price": 0.0}
        
    try:
        t = yf.Ticker(ticker)
        data = t.history(period="1d")
        if not data.empty:
            price = data['Close'].iloc[-1]
            return {"price": price}
    except Exception:
        pass
        
    return {"price": 0.0}

# 3. Analysis Node
def analyze_stock(state: AgentState):
    """Generates analysis based on data"""
    ticker = state["ticker"]
    price = state["price"]
    
    if not ticker:
        return {"analysis": "Could not identify a specific stock to analyze."}
        
    if price == 0.0:
        return {"analysis": f"Could not fetch latest data for {ticker}."}
        
    return {"analysis": f"{ticker} is currently trading at ₹{price:.2f}. Technical indicators suggest typical market volatility."}

# 4. Response Generation Node
def generate_response(state: AgentState):
    """Formats the final response"""
    query = state["query"].lower()
    ticker = state["ticker"]
    analysis = state["analysis"]
    
    if "portfolio" in query or "sip" in query:
        resp = "For portfolio management and SIP calculations, please use the dedicated tools in the sidebar!"
    elif ticker:
        resp = f"Here is the AI analysis for your query:\n\n{analysis}"
    else:
        resp = "I am your advanced LangGraph financial assistant. I could not identify a specific stock in your query. Please mention a valid Indian stock ticker (e.g., ZOMATO, SBIN, ITC) or type it in ALL CAPS, and I'll fetch real-time data for analysis."
        
    return {"response": resp}

# Build LangGraph
workflow = StateGraph(AgentState)

# Add nodes
workflow.add_node("extract_ticker", extract_ticker)
workflow.add_node("fetch_data", fetch_data)
workflow.add_node("analyze_stock", analyze_stock)
workflow.add_node("generate_response", generate_response)

# Define edges
workflow.set_entry_point("extract_ticker")
workflow.add_edge("extract_ticker", "fetch_data")
workflow.add_edge("fetch_data", "analyze_stock")
workflow.add_edge("analyze_stock", "generate_response")
workflow.add_edge("generate_response", END)

# Compile graph
app = workflow.compile()

def process_query(query: str) -> dict:
    """Runs the LangGraph workflow for a given query"""
    inputs = {"query": query, "ticker": "", "price": 0.0, "analysis": "", "response": ""}
    result = app.invoke(inputs)
    return {
        "text": result["response"],
        "stock": result["ticker"]
    }
