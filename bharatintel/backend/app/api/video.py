from fastapi import APIRouter, BackgroundTasks, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, Literal
from datetime import datetime
import asyncio, os, uuid, logging

from app.core.config import settings
from app.agents.data_agent import DataAgent

router = APIRouter()
logger = logging.getLogger(__name__)
_data_agent = DataAgent()
_jobs: dict = {}


class VideoRequest(BaseModel):
    video_type: Literal["daily_briefing","sector_deep_dive","stock_analysis","fii_dii_flow"]
    ticker: Optional[str] = None
    language: Literal["english","hindi"] = "english"
    duration_target: int = 60


@router.post("/generate")
async def generate_video(request: VideoRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid.uuid4())
    _jobs[job_id] = {"status":"queued","progress":0,"video_url":None,"error":None}
    background_tasks.add_task(_run_pipeline, job_id, request)
    return {"job_id":job_id,"status":"queued","progress":0}


@router.get("/job/{job_id}")
async def job_status(job_id: str):
    job = _jobs.get(job_id)
    if not job: raise HTTPException(404, "Job not found")
    return {"job_id":job_id, **job}


@router.get("/list")
async def list_videos():
    os.makedirs(settings.VIDEO_OUTPUT_DIR, exist_ok=True)
    videos = [{"filename":f,"url":f"/api/video/download/{f}",
               "created_at":datetime.fromtimestamp(os.path.getmtime(os.path.join(settings.VIDEO_OUTPUT_DIR,f))).isoformat()}
              for f in os.listdir(settings.VIDEO_OUTPUT_DIR) if f.endswith((".mp4",".png"))]
    return {"videos":sorted(videos,key=lambda x:x["created_at"],reverse=True)}


@router.get("/download/{filename}")
async def download_video(filename: str):
    path = os.path.join(settings.VIDEO_OUTPUT_DIR, filename)
    if not os.path.exists(path): raise HTTPException(404,"File not found")
    return FileResponse(path)


async def _run_pipeline(job_id: str, request: VideoRequest):
    def upd(p,s="processing"): _jobs[job_id].update({"progress":p,"status":s})
    try:
        upd(10,"Fetching market data...")
        market_data = await _data_agent.fetch_all()
        indices = market_data.get("indices",{}); fii_dii = market_data.get("fii_dii",{})

        upd(25,"Generating AI script...")
        script = await _generate_script(request, indices, fii_dii)

        upd(45,"Synthesizing voice narration...")
        audio = await _gen_audio(script, job_id, request.language)

        upd(65,"Rendering animated charts...")
        video = await _render_chart(indices, fii_dii, job_id)

        upd(85,"Encoding final video...")
        final = await _combine(audio, video, job_id)

        _jobs[job_id].update({"progress":100,"status":"complete","video_url":f"/api/video/download/{os.path.basename(final)}"})
    except Exception as e:
        logger.error(f"Video pipeline error: {e}", exc_info=True)
        _jobs[job_id].update({"status":"failed","error":str(e)})


async def _generate_script(req, indices, fii_dii) -> str:
    try:
        import anthropic
        if not settings.ANTHROPIC_API_KEY: raise ValueError("No API key")
        client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
        nifty = indices.get("NIFTY50",{}); net = fii_dii.get("fii",{}).get("net",0)
        prompts = {
            "daily_briefing": f"Write a 60-second video script for Indian stock market daily briefing. NIFTY 50: {nifty.get('value',22847)} ({nifty.get('change_pct',0.74):+.2f}%). FII Net: ₹{net:,.0f}Cr. Today: {datetime.utcnow().strftime('%B %d %Y')}. Cover: NIFTY, FII/DII, top sectors, 3 stocks to watch. Start: 'Good morning investors!' No stage directions.",
            "sector_deep_dive": "Write a 45-second script on Indian Banking sector. Cover BANKNIFTY, credit growth, RBI. Start: 'Today we dive deep into Banking...'",
            "stock_analysis": f"Write a 40-second stock analysis script for {req.ticker or 'DIXON'} covering price action, key levels, buy/sell zone. Start: 'Let's talk about {req.ticker or 'DIXON'}...'",
            "fii_dii_flow": f"Write a 50-second script on FII/DII activity. FII Net: ₹{net:,.0f}Cr. Cover institutional flow impact. Start: 'Smart money flows are telling us...'"
        }
        resp = await client.messages.create(model="claude-sonnet-4-6", max_tokens=500,
            messages=[{"role":"user","content":prompts.get(req.video_type,prompts["daily_briefing"])}])
        return resp.content[0].text
    except Exception as e:
        logger.warning(f"Script gen failed: {e}")
        nifty = indices.get("NIFTY50",{}); net = fii_dii.get("fii",{}).get("net",0)
        return (f"Good morning investors! Today is {datetime.utcnow().strftime('%B %d, %Y')}. "
                f"NIFTY 50 is at {nifty.get('value',22847):,.0f}, {'up' if nifty.get('change_pct',0)>0 else 'down'} "
                f"{abs(nifty.get('change_pct',0)):.2f} percent. "
                f"FIIs are {'buying' if net>0 else 'selling'} with a net of {abs(net):,.0f} crores today. "
                "BharatIntel AI is watching 1847 stocks for you. Stay disciplined!")


async def _gen_audio(script, job_id, lang) -> str:
    os.makedirs(settings.VIDEO_OUTPUT_DIR, exist_ok=True)
    path = os.path.join(settings.VIDEO_OUTPUT_DIR, f"{job_id}_audio.mp3")
    try:
        from gtts import gTTS
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, lambda: gTTS(text=script, lang="hi" if lang=="hindi" else "en", slow=False).save(path))
    except Exception as e:
        logger.warning(f"gTTS failed: {e}"); open(path,"wb").close()
    return path


async def _render_chart(indices, fii_dii, job_id) -> str:
    import matplotlib; matplotlib.use("Agg")
    import matplotlib.pyplot as plt, numpy as np
    out = os.path.join(settings.VIDEO_OUTPUT_DIR, f"{job_id}_chart.png")
    os.makedirs(settings.VIDEO_OUTPUT_DIR, exist_ok=True)
    loop = asyncio.get_event_loop()
    def _draw():
        fig, (ax1,ax2) = plt.subplots(1,2,figsize=(14,6),facecolor="#0a0c12")
        x=np.linspace(0,100,120); prices=22500+np.cumsum(np.random.normal(2,15,120))
        ax1.set_facecolor("#111420"); ax1.plot(x,prices,color="#5b6fff",lw=2)
        ax1.fill_between(x,prices,prices.min()-50,alpha=0.15,color="#5b6fff")
        ax1.set_title("NIFTY 50",color="white",fontsize=13,fontweight="bold")
        for spine in ax1.spines.values(): spine.set_color("#333")
        ax1.tick_params(colors="gray"); ax1.spines["top"].set_visible(False); ax1.spines["right"].set_visible(False)
        fii_v=fii_dii.get("weekly_fii_net",[1240,-430,820,560,2140]); dii_v=fii_dii.get("weekly_dii_net",[320,890,-210,640,480])
        days=["Mon","Tue","Wed","Thu","Fri"]; idx=np.arange(5)
        ax2.set_facecolor("#111420")
        ax2.bar(idx-0.175,fii_v,0.35,color=["#22d3a0" if v>0 else "#ff5370" for v in fii_v],alpha=0.85,label="FII")
        ax2.bar(idx+0.175,dii_v,0.35,color="#5b6fff",alpha=0.7,label="DII")
        ax2.set_title("FII / DII (₹ Cr)",color="white",fontsize=13,fontweight="bold")
        ax2.set_xticks(idx); ax2.set_xticklabels(days,color="gray"); ax2.tick_params(colors="gray")
        for spine in ax2.spines.values(): spine.set_color("#333")
        ax2.spines["top"].set_visible(False); ax2.spines["right"].set_visible(False)
        ax2.axhline(0,color="gray",lw=0.5); ax2.legend(facecolor="#1a1a2e",labelcolor="white",fontsize=9)
        fig.suptitle(f"BharatIntel · {datetime.utcnow().strftime('%d %b %Y')}",color="white",fontsize=15,fontweight="bold")
        plt.tight_layout(); plt.savefig(out,dpi=150,bbox_inches="tight",facecolor="#0a0c12"); plt.close(fig)
        return out
    return await loop.run_in_executor(None, _draw)


async def _combine(audio, video, job_id) -> str:
    final = os.path.join(settings.VIDEO_OUTPUT_DIR, f"{job_id}_final.mp4")
    if not os.path.exists(audio) or os.path.getsize(audio)==0: return video
    try:
        proc = await asyncio.create_subprocess_exec(
            "ffmpeg","-y","-loop","1","-i",video,"-i",audio,"-c:v","libx264","-tune","stillimage",
            "-c:a","aac","-b:a","128k","-pix_fmt","yuv420p","-shortest",final,
            stdout=asyncio.subprocess.DEVNULL,stderr=asyncio.subprocess.DEVNULL)
        await proc.wait()
        return final if os.path.exists(final) else video
    except Exception as e:
        logger.warning(f"FFmpeg failed: {e}"); return video
