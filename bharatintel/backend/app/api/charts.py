from fastapi import APIRouter, Query
from typing import Optional
import pandas as pd, numpy as np
from datetime import datetime
import asyncio

from app.agents.data_agent import DataAgent, NSE_WATCHLIST

router = APIRouter()
_data_agent = DataAgent()


def compute_indicators(df: pd.DataFrame) -> dict:
    close, high, low, volume = df["Close"], df["High"], df["Low"], df["Volume"]
    delta = close.diff(); gain = delta.clip(lower=0); loss = -delta.clip(upper=0)
    rsi = 100 - (100/(1 + gain.rolling(14).mean()/(loss.rolling(14).mean()+1e-9)))
    ema12 = close.ewm(span=12).mean(); ema26 = close.ewm(span=26).mean()
    macd = ema12-ema26; sig = macd.ewm(span=9).mean()
    ma20 = close.rolling(20).mean(); std20 = close.rolling(20).std()
    tr = pd.concat([high-low,(high-close.shift()).abs(),(low-close.shift()).abs()],axis=1).max(axis=1)
    vol_avg = volume.rolling(20).mean().iloc[-1]
    return {
        "rsi": float(rsi.iloc[-1]) if not rsi.empty else 50.0,
        "macd": float(macd.iloc[-1]) if not macd.empty else 0.0,
        "macd_signal": float(sig.iloc[-1]) if not sig.empty else 0.0,
        "macd_hist": float((macd-sig).iloc[-1]) if not macd.empty else 0.0,
        "bb_upper": float((ma20+2*std20).iloc[-1]) if not ma20.empty else 0.0,
        "bb_lower": float((ma20-2*std20).iloc[-1]) if not ma20.empty else 0.0,
        "ma20": float(ma20.iloc[-1]) if not ma20.empty else 0.0,
        "ma50": float(close.rolling(50).mean().iloc[-1]) if len(close)>=50 else 0.0,
        "ma200": float(close.rolling(200).mean().iloc[-1]) if len(close)>=200 else 0.0,
        "atr": float(tr.rolling(14).mean().iloc[-1]) if not tr.empty else 0.0,
        "volume_vs_avg": float(volume.iloc[-1]/max(vol_avg,1)) if vol_avg>0 else 1.0,
    }


def detect_patterns(df: pd.DataFrame, ind: dict) -> list:
    patterns=[]; cmp=float(df["Close"].iloc[-1]); rsi=ind["rsi"]; macd=ind["macd"]
    if 50<rsi<70: patterns.append({"name":"RSI Breakout","type":"BULLISH","description":f"RSI ({rsi:.1f}) breaking out from consolidation. Momentum building.","confidence":min(0.82,0.55+(rsi-50)/100),"breakout_level":round(cmp*1.03,0)})
    if macd>ind["macd_signal"] and ind["macd_hist"]>0: patterns.append({"name":"MACD Bullish Crossover","type":"BULLISH","description":f"MACD crossed above signal. Histogram positive ({ind['macd_hist']:.1f}). Bullish shift.","confidence":0.68,"breakout_level":round(cmp*1.04,0)})
    if ind["ma20"]>0 and cmp>ind["ma20"]*1.01: patterns.append({"name":"Uptrend — Above 20MA","type":"BULLISH","description":f"CMP ₹{cmp:,.0f} above 20MA (₹{ind['ma20']:,.0f}). Uptrend intact. Buy on dips to MA.","confidence":0.65,"breakout_level":round(cmp*1.05,0)})
    if rsi>72: patterns.append({"name":"RSI Overbought","type":"BEARISH","description":f"RSI {rsi:.1f} — overbought. Consider booking partial profits.","confidence":0.60,"breakout_level":0})
    if ind["ma50"]>0 and cmp<ind["ma50"]*0.99: patterns.append({"name":"Below 50MA — Caution","type":"BEARISH","description":f"Price below 50MA ₹{ind['ma50']:,.0f}. Wait for reclaim before buying.","confidence":0.65,"breakout_level":0})
    if ind["volume_vs_avg"]>1.5 and float(df["Close"].pct_change().iloc[-1])>0.01: patterns.append({"name":"Volume Surge + Up Day","type":"BULLISH","description":f"Volume {ind['volume_vs_avg']:.1f}x avg. Smart money accumulation.","confidence":0.62,"breakout_level":round(cmp*1.06,0)})
    return patterns[:3]


@router.get("/analyze/{ticker}")
async def analyze_ticker(ticker: str, period: str = Query("6mo")):
    df = await _data_agent.fetch_historical(ticker.upper(), period=period)
    if df.empty: return {"error": f"No data for {ticker}"}
    ind = compute_indicators(df); patterns = detect_patterns(df, ind); cmp = float(df["Close"].iloc[-1])
    chart_data = [{"date":str(idx.date()),"open":round(float(r["Open"]),2),"high":round(float(r["High"]),2),
                   "low":round(float(r["Low"]),2),"close":round(float(r["Close"]),2),"volume":int(r["Volume"])}
                  for idx,r in df.tail(120).iterrows()]
    return {"ticker":ticker.upper(),"cmp":round(cmp,2),"indicators":ind,"patterns":patterns,
            "support":round(float(df["Low"].rolling(20).min().tail(5).mean()),0),
            "resistance":round(float(df["High"].rolling(20).max().tail(5).mean()),0),
            "chart_data":chart_data,"period":period,"analyzed_at":datetime.utcnow().isoformat()}


@router.get("/scan/breakouts")
async def scan_breakouts(limit: int = Query(10, le=20)):
    tickers = [t.replace(".NS","") for t in NSE_WATCHLIST[:15]]
    results=[]
    dfs = await asyncio.gather(*[_data_agent.fetch_historical(t,"3mo") for t in tickers], return_exceptions=True)
    for ticker,df in zip(tickers,dfs):
        if isinstance(df,Exception) or df.empty: continue
        try:
            ind=compute_indicators(df); patterns=detect_patterns(df,ind)
            bullish=[p for p in patterns if p["type"]=="BULLISH"]
            if bullish:
                results.append({"ticker":ticker,"cmp":round(float(df["Close"].iloc[-1]),2),
                                 "top_pattern":bullish[0]["name"],"confidence":bullish[0]["confidence"],
                                 "rsi":round(ind["rsi"],1),"volume_ratio":round(ind["volume_vs_avg"],2)})
        except Exception: pass
    results.sort(key=lambda x:x["confidence"],reverse=True)
    return {"breakouts":results[:limit],"scanned":len(tickers),"found":len(results)}
