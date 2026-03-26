let socket: WebSocket | null = null;
let clientId = '';
const listeners: Record<string, ((data: any) => void)[]> = {};

export function connectWS(id?: string) {
  const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000';
  clientId = id || Math.random().toString(36).slice(2);
  if (socket?.readyState === WebSocket.OPEN) return;
  socket = new WebSocket(`${WS_URL}/ws/${clientId}`);
  socket.onopen = () => { console.log('WS connected'); ping(); };
  socket.onmessage = (e) => {
    try {
      const msg = JSON.parse(e.data);
      const cbs = listeners[msg.type] || [];
      cbs.forEach(cb => cb(msg.data || msg));
    } catch {}
  };
  socket.onclose = () => { setTimeout(() => connectWS(clientId), 3000); };
  socket.onerror = (e) => console.error('WS error', e);
}

function ping() {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: 'ping' }));
    setTimeout(ping, 30000);
  }
}

export function onWS(type: string, cb: (data: any) => void) {
  if (!listeners[type]) listeners[type] = [];
  listeners[type].push(cb);
  return () => { listeners[type] = listeners[type].filter(f => f !== cb); };
}

export function subscribePortfolio(tickers: string[]) {
  if (socket?.readyState === WebSocket.OPEN)
    socket.send(JSON.stringify({ type: 'subscribe_portfolio', tickers }));
}
