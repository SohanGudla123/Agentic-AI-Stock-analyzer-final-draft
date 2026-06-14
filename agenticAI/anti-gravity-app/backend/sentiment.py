from transformers import pipeline

# We use a lightweight transformer model for financial sentiment
# distilbert-base-uncased-finetuned-sst-2-english is fast and good for general sentiment
try:
    sentiment_pipeline = pipeline("sentiment-analysis", model="distilbert-base-uncased-finetuned-sst-2-english")
except Exception as e:
    print(f"Warning: Could not load transformers pipeline. Error: {e}")
    sentiment_pipeline = None

def analyze_sentiment_transformer(text: str) -> dict:
    """
    Analyzes the sentiment of a given text using HuggingFace Transformers.
    Returns a dict with 'label' (positive/negative/neutral) and 'score'.
    """
    if not text:
        return {"label": "neutral", "score": 0.0}
        
    if sentiment_pipeline:
        try:
            result = sentiment_pipeline(text)[0]
            label = result['label'].lower() # 'positive' or 'negative'
            score = result['score']
            return {"label": label, "score": score}
        except Exception:
            pass
            
    # Fallback to simple keyword logic if model fails or isn't loaded
    bull_words = ['rise', 'gain', 'surge', 'bullish', 'beat', 'profit', 'record', 'high', 'growth', 'positive']
    bear_words = ['fall', 'drop', 'loss', 'bearish', 'miss', 'decline', 'weak', 'sell', 'downgrade', 'negative']
    
    t = text.lower()
    score = 0
    for w in bull_words:
        if w in t: score += 1
    for w in bear_words:
        if w in t: score -= 1
        
    if score > 0:
        return {"label": "positive", "score": 0.8}
    elif score < 0:
        return {"label": "negative", "score": 0.8}
    return {"label": "neutral", "score": 0.5}
