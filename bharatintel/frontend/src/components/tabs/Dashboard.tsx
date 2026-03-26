'use client';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { fetchLiveSignals, fetchMarketOverview, Signal } from '@/lib/api';
import { useStore } from '@/store/useStore';
import MetricCard from '@/components/MetricCard';
import SignalCard from '@/components/SignalCard';
import SignalModal from '@/components/SignalModal';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function Dashboard() {
  const { signals, setSignals } = useStore();
  const [selected, setSelected] = useState<Signal | null>(null);

  const { data: liveData, isLoading } = useSWR('live-signals', fetchLiveSignals, { refreshInterval: 60000 });
  const { data: market } = useSWR('market-overview', fetchMarketOverview, { refreshInterval: 30000 });

  useEffect(() => {
    if (liveData?.signals) setSignals(liveData.signals);
  }, [liveData]);

  const indices = market?.indices || {};
  const fii = market?.fii_dii?.fii || { net: 2140, trend: 'BUYER' };
  const fiiWeekly = market?.fii_dii?.weekly_fii_net || [1240,-430,820,560,2140];
  const diiWeekly = market?.fii_dii?.weekly_dii_net || [320,890,-210,640,480];
  const days = ['Mon','Tue','Wed','Thu','Fri'];
  const fiiChartData = days.map((d, i) => ({ day: d, FII: fiiWeekly[i] || 0, DII: diiWeekly[i] || 0 }));

  const topSignals = (signals.length ? signals : liveData?.signals || []).slice(0, 3);

  const sectors = [
    { name: 'IT / Tech',  pct: '+1.8%', pos: true },
    { name: 'Banking',    pct: '+1.1%', pos: true },
    { name: 'Pharma',     pct: '+0.4%', pos: true },
    { name: 'Auto',       pct: '-0.6%', pos: false },
    { name: 'Energy',     pct: '+0.1%', pos: true },
    { name: 'FMCG',       pct: '-0.8%', pos: false },
  ];

  return (
    <div className="p-6">
      <div className="mb-4">
        <h1 className="text-xl font-bold">Market Intelligence Command Center</h1>
        <p className="text-muted text-xs mt-0.5">NSE/BSE · Real-time AI signals · {new Date().toDateString()}</p>
      </div>

      <div className="grid grid-cols-4 gap-3 mb-5">
        <MetricCard label="NIFTY 50"
          value={`${(indices.NIFTY50?.value || 22847).toLocaleString('en-IN')}`}
          change={`▲ +${(indices.NIFTY50?.change_pct || 0.74).toFixed(2)}% today`} changeColor="text-green" />
        <MetricCard label="SENSEX"
          value={`${(indices.SENSEX?.value || 75231).toLocaleString('en-IN')}`}
          change="▲ +0.61% today" changeColor="text-green" />
        <MetricCard label="AI Signals Today"
          value={String(signals.length || liveData?.signals?.length || 7)}
          change={`${topSignals.filter(s=>s.conviction==='HIGH').length} HIGH · ${topSignals.filter(s=>s.conviction==='MEDIUM').length} MEDIUM`} />
        <MetricCard label="FII Net Flow"
          value={`+₹${fii.net.toLocaleString('en-IN')}Cr`}
          change="Net Buyers" changeColor="text-green" />
      </div>

      <div className="grid grid-cols-[1fr_340px] gap-4">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-3">🔴 Top AI Signals</div>
          {isLoading && !topSignals.length ? (
            <div className="text-muted text-sm">Loading signals from AI engine...</div>
          ) : topSignals.map(s => (
            <SignalCard key={s.id} signal={s} onClick={() => setSelected(s)} />
          ))}
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-3">Market Overview</div>
          <div className="bg-bg2 border border-border rounded-xl p-4 mb-3">
            {[
              { name:'NIFTY 50',     val: indices.NIFTY50?.value || 22847,  pct: indices.NIFTY50?.change_pct || 0.74 },
              { name:'NIFTY BANK',   val: indices.BANKNIFTY?.value || 48320, pct: indices.BANKNIFTY?.change_pct || 1.1 },
              { name:'NIFTY IT',     val: indices.NIFTYIT?.value || 35420,   pct: indices.NIFTYIT?.change_pct || -0.3 },
              { name:'NIFTY MIDCAP', val: indices.NIFTYMIDCAP?.value || 45212, pct: indices.NIFTYMIDCAP?.change_pct || 0.9 },
              { name:'INDIA VIX',    val: indices.INDIAVIX?.value || 13.8,   pct: indices.INDIAVIX?.change_pct || -5.2 },
            ].map(idx => (
              <div key={idx.name} className="flex justify-between items-center py-2 border-b border-border last:border-0 text-xs">
                <span className="font-medium">{idx.name}</span>
                <span className={`font-mono ${idx.pct >= 0 ? 'text-green' : 'text-red'}`}>
                  {idx.val.toLocaleString('en-IN')} {idx.pct >= 0 ? '▲' : '▼'} {Math.abs(idx.pct).toFixed(2)}%
                </span>
              </div>
            ))}
          </div>

          <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-3">Sector Heatmap</div>
          <div className="bg-bg2 border border-border rounded-xl p-3 mb-3">
            <div className="grid grid-cols-2 gap-2">
              {sectors.map(s => (
                <div key={s.name} className={`p-2.5 rounded-lg border text-xs ${s.pos ? 'bg-green/10 border-green/20' : 'bg-red/10 border-red/20'}`}>
                  <div className="font-semibold">{s.name}</div>
                  <div className={s.pos ? 'text-green font-mono' : 'text-red font-mono'}>{s.pct}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-3">FII / DII Weekly Flow (₹ Cr)</div>
          <div className="bg-bg2 border border-border rounded-xl p-3">
            <ResponsiveContainer width="100%" height={130}>
              <BarChart data={fiiChartData} margin={{ top:4, right:4, left:-20, bottom:0 }}>
                <XAxis dataKey="day" tick={{ fill:'#7a7f96', fontSize:10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill:'#7a7f96', fontSize:9 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background:'#111420', border:'1px solid rgba(255,255,255,0.07)', borderRadius:8, fontSize:11 }} />
                <Bar dataKey="FII" radius={[2,2,0,0]}>
                  {fiiChartData.map((e, i) => <Cell key={i} fill={e.FII >= 0 ? '#22d3a0' : '#ff5370'} />)}
                </Bar>
                <Bar dataKey="DII" fill="#5b6fff" radius={[2,2,0,0]} fillOpacity={0.7} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      {selected && <SignalModal signal={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
