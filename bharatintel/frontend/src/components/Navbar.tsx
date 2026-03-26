'use client';
import { useStore } from '@/store/useStore';

const tabs = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'radar',     label: 'Opportunity Radar' },
  { id: 'charts',    label: 'Chart AI' },
  { id: 'chat',      label: 'Market GPT' },
  { id: 'video',     label: 'Video Engine' },
  { id: 'arch',      label: 'Architecture' },
];

export default function Navbar() {
  const { activeTab, setActiveTab, isConnected } = useStore();
  return (
    <nav className="sticky top-0 z-50 flex items-center justify-between px-6 h-14 border-b border-border bg-bg">
      <div className="text-lg font-extrabold bg-gradient-to-r from-accent to-accent2 bg-clip-text text-transparent">
        ⬡ BharatIntel
      </div>
      <div className="flex gap-1">
        {tabs.map(t => (
          <button key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === t.id
                ? 'bg-bg3 text-text border border-white/10'
                : 'text-muted hover:text-text hover:bg-bg3'
            }`}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 text-xs font-mono">
        <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green animate-pulse-dot' : 'bg-muted'}`} />
        <span className={isConnected ? 'text-green' : 'text-muted'}>
          {isConnected ? 'LIVE' : 'CONNECTING'}
        </span>
      </div>
    </nav>
  );
}
