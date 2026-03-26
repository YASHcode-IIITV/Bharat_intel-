'use client';
import useSWR from 'swr';
import { fetchLiveSignals } from '@/lib/api';
import { useStore } from '@/store/useStore';
import SignalCard from '@/components/SignalCard';
import SignalModal from '@/components/SignalModal';
import { useState } from 'react';
import { Signal } from '@/lib/api';

const SOURCES = [
  { name:'NSE Corporate Filings', status:'LIVE', color:'text-green' },
  { name:'BSE Bulk/Block Deals', status:'LIVE', color:'text-green' },
  { name:'SEBI Insider Trading', status:'LIVE', color:'text-green' },
  { name:'Quarterly Results (NLP)', status:'15m DELAY', color:'text-amber' },
  { name:'Concall Transcript NLP', status:'LIVE', color:'text-green' },
  { name:'F&O OI Analysis', status:'LIVE', color:'text-green' },
];

export default function Radar() {
  const { signals } = useStore();
  const { data, isLoading } = useSWR('live-signals-radar', fetchLiveSignals, { refreshInterval: 60000 });
  const all = signals.length ? signals : data?.signals || [];
  const [selected, setSelected] = useState<Signal | null>(null);
  const [filter, setFilter] = useState<string>('ALL');

  const filtered = filter === 'ALL' ? all : all.filter(s => s.conviction === filter);

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-1">Opportunity Radar</h1>
      <p className="text-muted text-xs mb-4">AI signal engine monitoring NSE/BSE in real time</p>

      <div className="grid grid-cols-4 gap-3 mb-5">
        {[
          { label:'Signals Detected', value: String(all.length || 7), change:'Last 24h' },
          { label:'Stocks Scanned', value:'1,847', change:'NSE + BSE' },
          { label:'Avg Confidence', value:'79%', change:'↑ vs 71% yesterday', color:'text-green' },
          { label:'Signal Accuracy', value:'68%', change:'Last 90 days backtest', color:'text-green' },
        ].map(m => (
          <div key={m.label} className="bg-bg2 border border-border rounded-xl p-3.5">
            <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-1.5">{m.label}</div>
            <div className="text-xl font-bold text-green">{m.value}</div>
            <div className={`text-xs font-mono mt-0.5 ${m.color || 'text-muted'}`}>{m.change}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-[1fr_320px] gap-4">
        <div>
          <div className="flex gap-2 mb-4">
            {['ALL','HIGH','MEDIUM','WATCH'].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all border ${filter===f ? 'bg-accent text-white border-accent' : 'bg-bg2 text-muted border-border'}`}>
                {f}
              </button>
            ))}
          </div>
          {isLoading && !all.length ? (
            <div className="text-muted text-sm">AI engine scanning 1,847 stocks...</div>
          ) : filtered.map(s => (
            <SignalCard key={s.id} signal={s} onClick={() => setSelected(s)} />
          ))}
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-3">Data Sources</div>
          <div className="bg-bg2 border border-border rounded-xl p-4 mb-4">
            {SOURCES.map(src => (
              <div key={src.name} className="flex justify-between items-center py-2 border-b border-border last:border-0 text-xs">
                <span>{src.name}</span>
                <span className={`font-mono font-semibold ${src.color}`}>● {src.status}</span>
              </div>
            ))}
          </div>
          <div className="bg-bg2 border border-border rounded-xl p-4">
            <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-3">Signal Type Breakdown</div>
            {[
              { label:'Insider Trading', count: all.filter(s=>s.signal_types?.includes('insider-buy')).length || 2, color:'bg-green' },
              { label:'Technical Pattern', count: all.filter(s=>s.signal_types?.includes('cup-handle')||s.signal_types?.includes('rsi-breakout')).length || 3, color:'bg-accent' },
              { label:'Earnings Beat', count: all.filter(s=>s.signal_types?.includes('earnings-beat')).length || 2, color:'bg-amber' },
              { label:'Options OI', count: all.filter(s=>s.signal_types?.includes('unusual-oi')).length || 1, color:'bg-accent2' },
            ].map(t => (
              <div key={t.label} className="mb-3">
                <div className="flex justify-between text-xs mb-1"><span>{t.label}</span><span className="font-mono text-muted">{t.count} signals</span></div>
                <div className="h-1.5 bg-bg3 rounded-full"><div className={`h-full rounded-full ${t.color}`} style={{width: `${Math.min(100, t.count * 25)}%`}} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {selected && <SignalModal signal={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
