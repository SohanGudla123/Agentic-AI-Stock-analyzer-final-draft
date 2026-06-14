from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

# Import our modular backend components
from sentiment import analyze_sentiment_transformer
from portfolio import optimize_portfolio
from agent import process_query

app = FastAPI(title="Track B - Financial Backend API")

# Allow React app to communicate
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For dev purposes; restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Data Models ─────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    query: str

class SentimentRequest(BaseModel):
    text: str

class PortfolioRequest(BaseModel):
    symbols: List[str]

# ─── REST Endpoints ──────────────────────────────────────────────────────────

@app.get("/")
def read_root():
    return {"message": "Track B FastAPI Backend is running."}

@app.post("/api/chat")
def chat(request: ChatRequest):
    """LangGraph powered AI Assistant endpoint"""
    response = process_query(request.query)
    return response

@app.post("/api/sentiment")
def sentiment(request: SentimentRequest):
    """Transformer powered sentiment analysis"""
    result = analyze_sentiment_transformer(request.text)
    return result

@app.post("/api/optimize")
def optimize(request: PortfolioRequest):
    """PyPortfolioOpt Modern Portfolio Theory endpoint"""
    weights = optimize_portfolio(request.symbols)
    return {"weights": weights}

# ─── WebSockets ──────────────────────────────────────────────────────────────

# Finnhub WebSocket token
FINNHUB_TOKEN = "d8hvdl1r01qgevbk5370"

@app.websocket("/ws/live")
async def websocket_endpoint(websocket: WebSocket):
    """
    Proxies live trade data from Finnhub to the React client.
    React connects here, backend connects to Finnhub, and streams data.
    """
    import json
    import asyncio
    import websockets
    
    await websocket.accept()
    
    # We will connect to Finnhub and subscribe to NIFTY/SENSEX approximations
    # Note: Free tier Finnhub doesn't support Indian indices via WS, so we'll mock a stream
    # or subscribe to a popular stock like RELIANCE if available.
    # For demonstration of streaming architecture, we will stream mock live updates.
    
    try:
        while True:
            # Send a heartbeat or mock update every 3 seconds
            await asyncio.sleep(3)
            import random
            
            # Simulate NIFTY 50 live update
            nifty_base = 22450.0
            nifty_update = nifty_base + (random.random() - 0.5) * 10
            
            payload = {
                "type": "trade",
                "data": [
                    {"s": "^NSEI", "p": round(nifty_update, 2), "t": int(asyncio.get_event_loop().time() * 1000)}
                ]
            }
            await websocket.send_text(json.dumps(payload))
            
    except WebSocketDisconnect:
        print("Client disconnected")
    except Exception as e:
        print(f"WebSocket error: {e}")
