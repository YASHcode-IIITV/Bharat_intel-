'use client';
import { useState, useRef, useEffect } from 'react';
import { sendChatMessage } from '@/lib/api';
import { useStore } from '@/store/useStore';

interface Msg { role: 'user'|'assistant'; content: string; sources?: string[]; }

const SUGGESTIONS = [
  'Should I hold DIXON?',
  'Best stocks under ₹500?',
  'Nifty outlook this week?',
  'IT sector risks?',
  'What is FII doing today?',
  'Analyse my portfolio',
];

export default function Chat() {
  const { sessionId, portfolio } = useStore();
  const [messages, setMessages] = useState<Msg[]>([{
    role: 'assistant',
    content: 'Namaste! 🙏 I\'m Market GPT — your AI investment advisor for Indian markets.\n\nI can see your portfolio and access live NSE/BSE data. Ask me anything:\n• "Should I hold or sell DIXON?"\n• "Best stocks under ₹500 for long term?"\n• "What is FII doing today?"\n\n*(Not SEBI registered advice)*',
  }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }); }, [messages]);

  const send = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');
    setMessages(m => [...m, { role:'user', content: msg }]);
    setLoading(true);
    try {
      const res = await sendChatMessage(msg, sessionId, portfolio.map(p => ({
        ticker: p.ticker, quantity: p.quantity, avg_cost: p.avg_cost, current_price: p.current_price
      })));
      setMessages(m => [...m, { role:'assistant', content: res.response, sources: res.sources }]);
    } catch (e) {
      setMessages(m => [...m, { role:'assistant', content: '⚠️ Unable to connect to AI engine. Check that ANTHROPIC_API_KEY is set in backend/.env and the backend is running.\n\nStart with: `cd backend && uvicorn app.main:app --reload`' }]);
    }
    setLoading(false);
  };

  const totalPnl = portfolio.reduce((acc, p) => acc + ((p.current_price||p.avg_cost) - p.avg_cost)*p.quantity, 0);

  return (
    <div className="grid grid-cols-[1fr_280px] h-[calc(100vh-56px)]">
      {/* Chat */}
      <div className="flex flex-col border-r border-border">
        <div className="p-4 border-b border-border">
          <h2 className="font-bold text-base">Market GPT</h2>
          <p className="text-xs text-muted mt-0.5">Portfolio-aware · Live NSE/BSE data · Claude-powered</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
          {messages.map((m, i) => (
            <div key={i} className={`max-w-[85%] animate-slide-in ${m.role==='user' ? 'self-end' : 'self-start'}`}>
              <div className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                m.role==='user'
                  ? 'bg-gradient-to-br from-accent to-accent2 text-white rounded-br-sm'
                  : 'bg-bg2 border border-border rounded-bl-sm'
              }`}
                dangerouslySetInnerHTML={{ __html: m.content.replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br/>') }}
              />
              {m.sources && (
                <div className="flex gap-1 mt-1 flex-wrap">
                  {m.sources.map(s => <span key={s} className="text-[10px] text-accent font-mono">{s}</span>)}
                </div>
              )}
              <div className="text-[10px] text-muted mt-1">{m.role==='user'?'You':'Market GPT'}</div>
            </div>
          ))}
          {loading && (
            <div className="self-start bg-bg2 border border-border rounded-2xl rounded-bl-sm px-4 py-3">
              <div className="flex gap-1.5">
                {[0,1,2].map(i => <span key={i} className={`w-1.5 h-1.5 rounded-full bg-muted typing-dot`} style={{animationDelay:`${i*0.2}s`}} />)}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="p-4 border-t border-border">
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => send(s)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-bg2 border border-border text-muted hover:border-accent hover:text-accent transition-all">
                {s}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key==='Enter' && send()}
              placeholder="Ask anything about Indian markets..."
              className="flex-1 bg-bg2 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-text placeholder-muted outline-none focus:border-accent" />
            <button onClick={() => send()}
              className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-xl bg-accent text-white text-base hover:opacity-85 transition-opacity">↑</button>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <div className="overflow-y-auto p-4">
        <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-3">My Portfolio</div>
        <div className="bg-bg2 border border-border rounded-xl p-3 mb-3">
          {portfolio.map(p => {
            const pnl = ((p.current_price||p.avg_cost)-p.avg_cost)*p.quantity;
            const pct = ((p.current_price||p.avg_cost)-p.avg_cost)/p.avg_cost*100;
            return (
              <div key={p.ticker} className="flex justify-between items-center py-2 border-b border-border last:border-0 text-xs">
                <span className="font-mono font-semibold">{p.ticker}</span>
                <span className={`font-mono ${pnl>=0?'text-green':'text-red'}`}>
                  {pnl>=0?'+':''}{pnl.toLocaleString('en-IN',{maximumFractionDigits:0})} ({pct>=0?'+':''}{pct.toFixed(1)}%)
                </span>
              </div>
            );
          })}
        </div>
        <div className="bg-bg2 border border-border rounded-xl p-3 mb-3">
          <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-2">Portfolio Health</div>
          <div className={`text-2xl font-bold ${totalPnl>=0?'text-green':'text-red'}`}>
            {totalPnl>=0?'+':''}{totalPnl.toLocaleString('en-IN',{maximumFractionDigits:0})}
          </div>
          <div className="text-xs text-muted mt-0.5">Total unrealized P&L</div>
          {[
            { l:'XIRR', v:'+18.4%', c:'text-green' },
            { l:'Risk Score', v:'6.2/10', c:'text-amber' },
            { l:'Diversification', v:'MEDIUM', c:'text-amber' },
          ].map(r => (
            <div key={r.l} className="flex justify-between text-xs py-1.5 border-t border-border mt-2 first-of-type:mt-2">
              <span className="text-muted">{r.l}</span>
              <span className={`font-mono ${r.c}`}>{r.v}</span>
            </div>
          ))}
        </div>
        <div className="bg-bg2 border border-border rounded-xl p-3">
          <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-2">AI Alerts</div>
          <div className="text-xs leading-relaxed text-[#c0c4d6]">
            🔴 <strong className="text-text">INFY</strong> — Review position. Guidance cut. SL at ₹1,580.<br/><br/>
            🟢 <strong className="text-text">DIXON</strong> — Breakout imminent. Add on dips ₹8,000.
          </div>
        </div>
      </div>
    </div>
  );
}
