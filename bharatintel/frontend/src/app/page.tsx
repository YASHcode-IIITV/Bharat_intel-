'use client';
import { useEffect } from 'react';
import { useStore } from '@/store/useStore';
import Navbar from '@/components/Navbar';
import Dashboard from '@/components/tabs/Dashboard';
import Radar from '@/components/tabs/Radar';
import ChartAI from '@/components/tabs/ChartAI';
import Chat from '@/components/tabs/Chat';
import VideoEngine from '@/components/tabs/VideoEngine';
import Architecture from '@/components/tabs/Architecture';
import { connectWS, onWS } from '@/lib/websocket';

export default function Home() {
  const { activeTab, setConnected, addSignal } = useStore();

  useEffect(() => {
    connectWS();
    const offConn = onWS('connected', () => setConnected(true));
    const offSig  = onWS('new_signal', (data) => addSignal(data));
    const offPong = onWS('pong', () => {});
    return () => { offConn(); offSig(); offPong(); };
  }, []);

  return (
    <main className="min-h-screen bg-bg text-text">
      <Navbar />
      <div className="max-h-[calc(100vh-56px)] overflow-y-auto">
        {activeTab === 'dashboard'  && <Dashboard />}
        {activeTab === 'radar'      && <Radar />}
        {activeTab === 'charts'     && <ChartAI />}
        {activeTab === 'chat'       && <Chat />}
        {activeTab === 'video'      && <VideoEngine />}
        {activeTab === 'arch'       && <Architecture />}
      </div>
    </main>
  );
}
