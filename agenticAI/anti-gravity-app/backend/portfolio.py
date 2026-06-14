import yfinance as yf
import pandas as pd
import numpy as np

def optimize_portfolio(symbols: list) -> dict:
    """
    Given a list of stock symbols, calculates portfolio weights.
    (Simplified heuristic version due to missing C++ compiler for cvxpy/PyPortfolioOpt on Windows).
    Assigns weights based on inverse historical volatility.
    """
    if not symbols:
        return {}
        
    try:
        data = yf.download(symbols, period="1y")['Close']
        if isinstance(data, pd.Series):
            return {symbols[0]: 1.0}
            
        data = data.dropna(axis=1, how='all').ffill().dropna()
        if data.empty:
            return {s: 1.0 / len(symbols) for s in symbols}

        # Calculate daily returns
        returns = data.pct_change().dropna()
        
        # Calculate historical volatility (standard deviation of returns)
        volatility = returns.std()
        
        # Heuristic: Inverse Volatility Weighting (less volatile stocks get higher weight)
        inv_vol = 1.0 / volatility
        weights = inv_vol / inv_vol.sum()
        
        return dict(weights)

    except Exception as e:
        print(f"Error during portfolio optimization: {e}")
        return {s: 1.0 / len(symbols) for s in symbols}
