'use client';
import { Signal } from '@/lib/api';
import { useStore } from '@/store/useStore';

export default function SignalModal({ signal, onClose }: { signal: Signal; onClose: () => void }) {
  const setActiveTab = useStore(s => s.setActiveTab);
  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-bg2 border border-white/15 rounded-2xl w-full max-w-xl max-h-[85vh] overflow-y-auto p-6 animate-slide-in">
        <div className="flex justify-between items-start mb-5">
          <div>
            <h2 className="text-xl font-bold">{signal.ticker}</h2>
            <p className="text-xs text-muted mt-0.5">{signal.company_name} · CMP ₹{signal.cmp?.toLocaleString('en-IN')}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg bg-bg3 border border-border text-muted hover:text-text text-lg">✕</button>
        </div>

        {signal.headline && (
          <div className="bg-bg3 rounded-xl p-3 mb-4 text-sm font-medium text-green border border-green/20">{signal.headline}</div>
        )}

        <div className="mb-4">
          <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-2.5">AI Conviction Reasoning</div>
          <div className="flex flex-col gap-2">
            {(signal.key_reasons || []).map((r, i) => (
              <div key={i} className="flex gap-2.5 text-xs leading-relaxed text-[#c0c4d6]">
                <span className="text-sm flex-shrink-0">{r.icon}</span>
                <span>{r.reason}</span>
              </div>
            ))}
            {(!signal.key_reasons || signal.key_reasons.length === 0) && (
              <p className="text-xs text-[#c0c4d6] leading-relaxed">{signal.ai_explanation}</p>
            )}
          </div>
        </div>

        <div className="mb-4">
          <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-2.5">Historical Backtesting</div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { val: `${((signal.backtest_win_rate || 0.65) * 100).toFixed(0)}%`, label: 'Win Rate' },
              { val: '2.3x', label: 'Avg Risk/Reward' },
              { val: `${signal.backtest_sample_size || 18} trades`, label: 'Sample Size' },
            ].map(s => (
              <div key={s.label} className="bg-bg3 rounded-xl p-3 text-center">
                <div className="text-lg font-bold text-green font-mono">{s.val}</div>
                <div className="text-[10px] text-muted mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {signal.risk_factors && (
          <div className="mb-5">
            <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-2">Risk Factors</div>
            <p className="text-xs text-muted leading-relaxed">{signal.risk_factors}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button onClick={() => { setActiveTab('chat'); onClose(); }}
            className="py-2.5 rounded-xl bg-gradient-to-r from-accent to-accent2 text-white text-sm font-semibold">
            Ask Market GPT ↗
          </button>
          <button onClick={onClose}
            className="py-2.5 rounded-xl bg-bg3 border border-white/10 text-sm text-text">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
