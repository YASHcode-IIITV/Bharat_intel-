import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Types ──────────────────────────────────────────────
export interface Signal {
  id: string;
  ticker: string;
  company_name: string;
  conviction: 'HIGH' | 'MEDIUM' | 'WATCH';
  confidence_score: number;
  signal_types: string[];
  headline: string;
  ai_explanation: string;
  key_reasons: { icon: string; reason: string }[];
  risk_factors: string;
  sources: string[];
  cmp: number;
  target_price: number;
  stop_loss: number;
  upside_pct: number;
  backtest_win_rate: number;
  backtest_sample_size: number;
  sentiment: string;
  time_horizon: string;
  detected_at: string;
}

export interface MarketIndex {
  value: number;
  change_pct: number;
}

export interface FiiDii {
  fii: { buy: number; sell: number; net: number; trend: string };
  dii: { buy: number; sell: number; net: number; trend: string };
  weekly_fii_net: number[];
  weekly_dii_net: number[];
}

export interface ChartData {
  date: string; open: number; high: number; low: number; close: number; volume: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  id?: number;
}

// ── API calls ──────────────────────────────────────────
export const fetchLiveSignals = () =>
  api.get<{ signals: Signal[]; market_snapshot: any }>('/api/signals/live').then(r => r.data);

export const fetchSignals = (conviction?: string) =>
  api.get<{ signals: Signal[] }>('/api/signals', { params: { conviction, limit: 20 } }).then(r => r.data);

export const fetchMarketOverview = () =>
  api.get<{ indices: Record<string, MarketIndex>; fii_dii: FiiDii }>('/api/market/overview').then(r => r.data);

export const fetchChartAnalysis = (ticker: string, period = '6mo') =>
  api.get<{ indicators: any; patterns: any[]; chart_data: ChartData[]; support: number; resistance: number; cmp: number }>
    (`/api/charts/analyze/${ticker}`, { params: { period } }).then(r => r.data);

export const fetchBreakouts = () =>
  api.get<{ breakouts: any[] }>('/api/charts/scan/breakouts').then(r => r.data);

export const sendChatMessage = (message: string, sessionId: string, portfolio: any[]) =>
  api.post<{ response: string; session_id: string; sources: string[] }>('/api/chat', {
    message, session_id: sessionId, portfolio
  }).then(r => r.data);

export const fetchPortfolio = (userId: string) =>
  api.get(`/api/portfolio/${userId}`).then(r => r.data);

export const generateVideo = (videoType: string, ticker?: string) =>
  api.post<{ job_id: string }>('/api/video/generate', {
    video_type: videoType, ticker, language: 'english', duration_target: 60
  }).then(r => r.data);

export const pollVideoJob = (jobId: string) =>
  api.get<{ job_id: string; status: string; progress: number; video_url?: string }>
    (`/api/video/job/${jobId}`).then(r => r.data);
