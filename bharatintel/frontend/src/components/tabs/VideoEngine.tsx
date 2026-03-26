'use client';
import { useState } from 'react';
import { generateVideo, pollVideoJob } from '@/lib/api';

const VIDEO_TYPES = [
  { id:'daily_briefing',   name:'Daily Briefing',    desc:'NIFTY + FII + Top signals' },
  { id:'sector_deep_dive', name:'Sector Deep Dive',  desc:'Rotation + sector stocks' },
  { id:'stock_analysis',   name:'Stock Analysis',    desc:'Single stock AI report' },
  { id:'fii_dii_flow',     name:'FII/DII Flow',      desc:'Institutional activity' },
];

const SAMPLE_VIDEOS = [
  { title:'Daily Market Summary', date:'Today 09:30 AM', duration:'1:24', type:'NIFTY · FII · Top Movers', bg:'from-[#0f2027] via-[#203a43] to-[#2c5364]' },
  { title:'Banking Sector Rotation', date:'Today 10:15 AM', duration:'0:52', type:'BANKNIFTY · HDFC · ICICI', bg:'from-[#1a0533] via-[#2d1b69] to-[#11998e]' },
  { title:'DIXON Signal Report', date:'Today 11:00 AM', duration:'0:38', type:'Signal · Technical · Insider', bg:'from-[#0a0c12] via-[#1a1f38] to-[#2d3561]' },
];

export default function VideoEngine() {
  const [selectedType, setSelectedType] = useState('daily_briefing');
  const [ticker, setTicker] = useState('');
  const [jobId, setJobId] = useState('');
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState('');
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async () => {
    setGenerating(true);
    setProgress(0);
    setStatus('Queuing...');
    setVideoUrl('');
    try {
      const job = await generateVideo(selectedType, ticker || undefined);
      setJobId(job.job_id);
      // Poll for status
      const poll = setInterval(async () => {
        try {
          const j = await pollVideoJob(job.job_id);
          setProgress(j.progress);
          setStatus(j.status);
          if (j.status === 'complete') {
            clearInterval(poll);
            setGenerating(false);
            if (j.video_url) setVideoUrl(j.video_url);
          } else if (j.status === 'failed') {
            clearInterval(poll);
            setGenerating(false);
            setStatus('Generation failed — check backend logs');
          }
        } catch { clearInterval(poll); setGenerating(false); }
      }, 1000);
    } catch (e) {
      setGenerating(false);
      setStatus('Error — is the backend running?');
    }
  };

  const steps = ['Fetching market data','Generating AI script','Synthesizing voice','Rendering charts','Encoding video','Complete'];
  const stepIdx = Math.floor(progress / 20);

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-1">AI Market Video Engine</h1>
      <p className="text-muted text-xs mb-5">Auto-generated videos with AI narration, animated charts, and real market data</p>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {SAMPLE_VIDEOS.map((v,i) => (
          <div key={i} className="bg-bg2 border border-border rounded-2xl overflow-hidden cursor-pointer hover:border-white/15 hover:-translate-y-0.5 transition-all">
            <div className={`h-36 flex items-center justify-center bg-gradient-to-br ${v.bg} relative`}>
              <div className="w-11 h-11 rounded-full bg-white/15 border-2 border-white/30 flex items-center justify-center text-lg hover:bg-accent transition-colors">▶</div>
              <div className="absolute bottom-2 right-2 text-[10px] font-mono bg-black/60 px-1.5 py-0.5 rounded">{v.duration}</div>
            </div>
            <div className="p-3">
              <div className="text-sm font-semibold mb-0.5">{v.title}</div>
              <div className="text-[10px] text-muted">{v.date}</div>
              <div className="flex gap-1 mt-2 flex-wrap">
                {v.type.split(' · ').map(t => (
                  <span key={t} className="text-[10px] font-mono px-1.5 py-0.5 bg-bg3 border border-border text-muted rounded">{t}</span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-bg2 border border-border rounded-2xl p-5">
        <h3 className="font-bold text-sm mb-1">Generate Custom AI Video</h3>
        <p className="text-xs text-muted mb-4">Script → AI Voice → Animated Charts → MP4 · Ready in ~30 seconds</p>

        <div className="grid grid-cols-2 gap-3 mb-4">
          {VIDEO_TYPES.map(t => (
            <div key={t.id} onClick={() => setSelectedType(t.id)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${selectedType===t.id ? 'border-accent bg-accent/10' : 'border-border bg-bg3'}`}>
              <div className="text-sm font-semibold mb-0.5">{t.name}</div>
              <div className="text-[11px] text-muted">{t.desc}</div>
            </div>
          ))}
        </div>

        {selectedType === 'stock_analysis' && (
          <input value={ticker} onChange={e=>setTicker(e.target.value.toUpperCase())}
            placeholder="Enter ticker (e.g. DIXON)"
            className="w-full bg-bg3 border border-border rounded-lg px-3 py-2 text-sm text-text placeholder-muted outline-none focus:border-accent mb-3" />
        )}

        <button onClick={handleGenerate} disabled={generating}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-accent2 text-white font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity">
          {generating ? `⚡ Generating... ${progress}%` : '⚡ Generate AI Video Now'}
        </button>

        {(generating || status) && (
          <div className="mt-4">
            <div className="flex flex-col gap-2">
              {steps.map((step, i) => (
                <div key={step} className="flex items-center gap-2 text-xs">
                  <span className={`w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] ${
                    i < stepIdx ? 'bg-green text-bg' : i === stepIdx ? 'bg-accent text-white animate-pulse' : 'bg-bg3 text-muted'
                  }`}>{i < stepIdx ? '✓' : i+1}</span>
                  <span className={i <= stepIdx ? 'text-text' : 'text-muted'}>{step}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 h-1.5 bg-bg3 rounded-full">
              <div className="h-full rounded-full bg-gradient-to-r from-accent to-green transition-all duration-500" style={{width:`${progress}%`}} />
            </div>
          </div>
        )}

        {videoUrl && (
          <div className="mt-4 p-3 bg-green/10 border border-green/30 rounded-xl text-sm text-green font-semibold">
            ✅ Video ready! <a href={`${process.env.NEXT_PUBLIC_API_URL}${videoUrl}`} target="_blank" className="underline">Download MP4</a>
          </div>
        )}
      </div>
    </div>
  );
}
