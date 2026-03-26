'use client';
import { Signal } from '@/lib/api';
import { useState } from 'react';

const convColor = { HIGH: 'text-green border-green/30 bg-green/10', MEDIUM: 'text-amber border-amber/30 bg-amber/10', WATCH: 'text-accent border-accent/30 bg-accent/10' };
const barColor  = { HIGH: 'bg-green', MEDIUM: 'bg-amber', WATCH: 'bg-accent' };

export default function SignalCard({ signal, onClick }: { signal: Signal; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className="relative bg-bg2 border border-border rounded-2xl p-4 mb-3 cursor-pointer transition-all hover:border-white/15 hover:bg-bg3 hover:-translate-y-0.5 overflow-hidden"
    >
      <div className={`absolute top-0 left-0 right-0 h-0.5 ${barColor[signal.conviction]}`} />
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-sm font-semibold">{signal.ticker}</span>
        <span className={`text-xs font-bold px-2 py-0.5 rounded border ${convColor[signal.conviction]}`}>
          {signal.conviction} · {(signal.confidence_score * 100).toFixed(0)}%
        </span>
      </div>
      <p className="text-xs leading-relaxed text-[#c0c4d6] mb-3">
        {signal.headline || signal.ai_explanation?.slice(0, 120) + '...'}
      </p>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {signal.signal_types.map(t => (
          <span key={t} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-bg3 text-muted border border-border">{t}</span>
        ))}
      </div>
      <div className="flex gap-4 text-[11px] font-mono pt-2 border-t border-border">
        <span>₹{signal.cmp?.toLocaleString('en-IN')}</span>
        <span className="text-green">▲ Target ₹{signal.target_price?.toLocaleString('en-IN')} (+{signal.upside_pct}%)</span>
        <span className="text-red">SL ₹{signal.stop_loss?.toLocaleString('en-IN')}</span>
      </div>
    </div>
  );
}
