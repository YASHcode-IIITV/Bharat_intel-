import { create } from 'zustand';
import { Signal } from '@/lib/api';

interface PortfolioItem {
  ticker: string; quantity: number; avg_cost: number; current_price?: number;
}

interface Store {
  signals: Signal[];
  setSignals: (s: Signal[]) => void;
  addSignal: (s: Signal) => void;

  portfolio: PortfolioItem[];
  setPortfolio: (p: PortfolioItem[]) => void;

  sessionId: string;
  setSessionId: (id: string) => void;

  isConnected: boolean;
  setConnected: (v: boolean) => void;

  activeTab: string;
  setActiveTab: (t: string) => void;
}

export const useStore = create<Store>((set, get) => ({
  signals: [],
  setSignals: (signals) => set({ signals }),
  addSignal: (signal) => set(s => {
    const exists = s.signals.find(x => x.id === signal.id);
    if (exists) return s;
    return { signals: [signal, ...s.signals].slice(0, 50) };
  }),

  portfolio: [
    { ticker: 'DIXON', quantity: 10, avg_cost: 6400, current_price: 8240 },
    { ticker: 'INFY',  quantity: 50, avg_cost: 1700, current_price: 1595 },
    { ticker: 'HDFCBANK', quantity: 20, avg_cost: 1640, current_price: 1840 },
    { ticker: 'ZOMATO',  quantity: 200, avg_cost: 205, current_price: 223 },
    { ticker: 'CAMS', quantity: 15, avg_cost: 3250, current_price: 3120 },
  ],
  setPortfolio: (portfolio) => set({ portfolio }),

  sessionId: Math.random().toString(36).slice(2),
  setSessionId: (sessionId) => set({ sessionId }),

  isConnected: false,
  setConnected: (isConnected) => set({ isConnected }),

  activeTab: 'dashboard',
  setActiveTab: (activeTab) => set({ activeTab }),
}));
