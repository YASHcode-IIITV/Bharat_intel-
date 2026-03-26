'use client';
import { useState } from 'react';
import useSWR from 'swr';
import { fetchChartAnalysis } from '@/lib/api';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

const TICKERS = ['DIXON','CAMS','RELIANCE','INFY','HDFCBANK','ZOMATO','TCS','WIPRO'];
const PERIODS = [{ v:'1mo', l:'1M' },{ v:'3mo', l:'3M' },{ v:'6mo', l:'6M' },{ v:'1y', l:'1Y' }];

export default function ChartAI() {
  const [ticker, setTicker] = useState('DIXON');
  const [period, setPeriod] = useState('6mo');

  const { data, isLoading } = useSWR(`chart-${ticker}-${period}`, () => fetchChartAnalysis(ticker, period), {
    refreshInterval: 120000,
  });

  const ind = data?.indicators || {};
  const patterns = data?.patterns || [];
  const chartData = data?.chart_data || [];
  const cmp = data?.cmp || 0;
  const topPattern = patterns[0];

  const convColor = (c: number) => c >= 0.75 ? 'text-green border-green/30' : c >= 0.6 ? 'text-amber border-amber/30' : 'text-red border-red/20';

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-1">Chart Pattern Intelligence</h1>
      <p className="text-muted text-xs mb-4">AI scans all NSE stocks for patterns with historical backtesting</p>

      <div className="flex gap-3 mb-4 flex-wrap">
        <select value={ticker} onChange={e => setTicker(e.target.value)}
          className="bg-bg2 border border-white/15 text-text text-sm px-3 py-2 rounded-lg outline-none cursor-pointer">
          {TICKERS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        {PERIODS.map(p => (
          <button key={p.v} onClick={() => setPeriod(p.v)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${period===p.v ? 'bg-accent text-white border-accent' : 'bg-bg2 text-muted border-border'}`}>
            {p.l}
          </button>
        ))}
      </div>

      {topPattern && (
        <div className="bg-bg2 border border-green/30 rounded-xl p-4 mb-4 flex gap-3">
          <div className="w-10 h-10 rounded-lg bg-green/15 flex items-center justify-center text-lg flex-shrink-0">📐</div>
          <div className="flex-1">
            <h4 className={`text-sm font-bold mb-1 ${topPattern.type === 'BULLISH' ? 'text-green' : 'text-red'}`}>
              {topPattern.name}
            </h4>
            <p className="text-xs text-muted leading-relaxed">{topPattern.description}</p>
            <div className="mt-2">
              <div className="text-[10px] text-muted font-mono mb-1">CONFIDENCE: {(topPattern.confidence * 100).toFixed(0)}%</div>
              <div className="h-1 bg-bg3 rounded-full w-full">
                <div className="h-full rounded-full bg-gradient-to-r from-green to-teal" style={{width:`${topPattern.confidence*100}%`}} />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-bg2 border border-border rounded-xl p-4 mb-4">
        {isLoading ? (
          <div className="h-56 flex items-center justify-center text-muted text-sm">Loading chart data...</div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chartData.slice(-60)} margin={{top:4,right:4,left:-20,bottom:0}}>
              <XAxis dataKey="date" tick={{fill:'#7a7f96',fontSize:9}} axisLine={false} tickLine={false}
                tickFormatter={d => d.slice(5)} interval={Math.floor(chartData.length/5)} />
              <YAxis tick={{fill:'#7a7f96',fontSize:9}} axisLine={false} tickLine={false}
                domain={['auto','auto']} tickFormatter={v => v.toLocaleString('en-IN')} />
              <Tooltip contentStyle={{background:'#111420',border:'1px solid rgba(255,255,255,0.07)',borderRadius:8,fontSize:11}}
                formatter={(v:any) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Close']} />
              {data?.support && <ReferenceLine y={data.support} stroke="#ff5370" strokeDasharray="3 3" label={{value:'Support',fill:'#ff5370',fontSize:10}} />}
              {data?.resistance && <ReferenceLine y={data.resistance} stroke="#22d3a0" strokeDasharray="3 3" label={{value:'Resistance',fill:'#22d3a0',fontSize:10}} />}
              <Line type="monotone" dataKey="close" stroke="#5b6fff" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid grid-cols-4 gap-3">
        {[
          { name:'RSI (14)', val: ind.rsi?.toFixed(1) || '--', signal: ind.rsi > 70 ? 'Overbought' : ind.rsi > 50 ? 'Bullish' : 'Neutral',
            color: ind.rsi > 70 ? 'text-red' : ind.rsi > 50 ? 'text-green' : 'text-amber' },
          { name:'MACD', val: ind.macd?.toFixed(1) || '--', signal: ind.macd > 0 ? 'Bullish' : 'Bearish',
            color: ind.macd > 0 ? 'text-green' : 'text-red' },
          { name:'Vol vs 20D', val: ind.volume_vs_avg?.toFixed(1)+'x' || '--', signal: ind.volume_vs_avg > 1.3 ? 'Accumulation' : 'Normal',
            color: ind.volume_vs_avg > 1.3 ? 'text-green' : 'text-muted' },
          { name:'ATR (14)', val: ind.atr?.toFixed(0) || '--', signal:'Moderate', color:'text-muted' },
        ].map(i => (
          <div key={i.name} className="bg-bg2 border border-border rounded-xl p-3 text-center">
            <div className="text-[10px] text-muted mb-1.5">{i.name}</div>
            <div className={`text-xl font-bold font-mono ${i.color}`}>{i.val}</div>
            <div className={`text-[10px] mt-1 ${i.color}`}>{i.signal}</div>
          </div>
        ))}
      </div>

      {patterns.length > 1 && (
        <div className="mt-4">
          <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-3">All Detected Patterns</div>
          <div className="flex flex-col gap-2">
            {patterns.slice(1).map((p, i) => (
              <div key={i} className="bg-bg2 border border-border rounded-xl p-3 flex justify-between items-center">
                <div>
                  <span className={`text-xs font-semibold ${p.type==='BULLISH'?'text-green':'text-red'}`}>{p.name}</span>
                  <p className="text-[11px] text-muted mt-0.5">{p.description.slice(0,80)}...</p>
                </div>
                <span className={`text-xs font-mono border px-2 py-0.5 rounded ${convColor(p.confidence)}`}>
                  {(p.confidence*100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
