"""Hengyan local demo. Run with python server.py. No document storage on server."""

from pathlib import Path
import sys, time, webbrowser, threading, os
from urllib.parse import urlparse
from uuid import uuid4
from fastapi import FastAPI, HTTPException, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.concurrency import run_in_threadpool
import uvicorn
from engine import analyze, ask, Question, configured, ModelError, MODEL
from extract import parse, packed, MAX_BYTES, DocumentError
from research import ResearchInput, Simulation, simulate, start_job, JOBS, LOCK

PORT = int(os.getenv('PORT', '8765'))
BIND = os.getenv('HY_BIND', '127.0.0.1')
PUBLIC_ORIGIN = os.getenv('HY_PUBLIC_ORIGIN', '').rstrip('/')
if PUBLIC_ORIGIN and (urlparse(PUBLIC_ORIGIN).scheme not in ('http', 'https') or not urlparse(PUBLIC_ORIGIN).netloc or urlparse(PUBLIC_ORIGIN).path):
    raise RuntimeError('HY_PUBLIC_ORIGIN must be an http(s) origin without a path.')
URL = f"http://127.0.0.1:{PORT}"
ROOT = Path(__file__).resolve().parent
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
valid_hosts = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}
if PUBLIC_ORIGIN:
    valid_hosts.add(urlparse(PUBLIC_ORIGIN).netloc)
gate = threading.BoundedSemaphore(3)


@app.exception_handler(RequestValidationError)
async def validation(request, err):
    return JSONResponse(
        {"detail": "请求内容不符合要求，请检查文件和文字长度。"}, status_code=422
    )


@app.middleware("http")
async def local_only(request: Request, call_next):
    host = request.headers.get("host", "")
    origin = request.headers.get("origin")
    allowed_origins = {'http://' + host}
    if PUBLIC_ORIGIN and urlparse(PUBLIC_ORIGIN).netloc == host:
        allowed_origins.add(PUBLIC_ORIGIN)
    if host not in valid_hosts or (origin and origin not in allowed_origins):
        return JSONResponse({"detail": "仅允许本机工作台访问。"}, status_code=403)
    if request.method == "POST":
        if (
            request.headers.get("x-hengyan") != "local"
            or request.headers.get("sec-fetch-site") == "cross-site"
        ):
            return JSONResponse({"detail": "请从本机工作台操作。"}, status_code=403)
        if (
            not request.headers.get("content-length", "").isdigit()
            or int(request.headers["content-length"]) > MAX_BYTES + 65536
        ):
            return JSONResponse(
                {"detail": "请选择 20 MB 以内的文件。"}, status_code=413
            )
    resp = await call_next(request)
    resp.headers["Cache-Control"] = "no-store"
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["Referrer-Policy"] = "no-referrer"
    resp.headers["Content-Security-Policy"] = (
        "default-src 'self'; object-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"
    )
    return resp


@app.get("/api/health")
def health():
    import os
    return {"app": "HengyanLocal", "configured": configured(), "model": MODEL,
            "searchConfigured": bool(os.getenv("TAVILY_API_KEY", "").strip()), "version": "3.0"}


@app.post("/api/research")
def research(payload: ResearchInput):
    if len(str(payload.project)) > 150000:
        raise HTTPException(422, "项目文字过长，请精简材料。")
    try:
        return start_job(payload)
    except ValueError as e:
        raise HTTPException(429, str(e)) from None


@app.get("/api/research/{job_id}")
def research_status(job_id: str):
    with LOCK:
        if job_id not in JOBS:
            raise HTTPException(404, "研究任务不存在或已过期。")
        return dict(JOBS[job_id])


@app.post("/api/simulate")
def simulation(payload: Simulation):
    return simulate(payload)


@app.get("/api/integrations")
def integrations():
    return {"skills": {"enabled": False, "endpoint": None}, "memory": "browser-localStorage", "automatic_writeback": False}


def extract(raw, name):
    try:
        return parse(raw, name)
    except DocumentError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None


@app.post("/api/preview")
async def preview(file: UploadFile):
    raw = await file.read(MAX_BYTES + 1)
    await file.close()
    d = await run_in_threadpool(extract, raw, file.filename or "")
    return {k: v for k, v in d.items() if k != "parts"} | {
        "preview": packed(d["parts"])[:520],
        "units": len(d["parts"]),
    }


@app.post("/api/material")
async def material(file: UploadFile):
    raw = await file.read(MAX_BYTES + 1)
    await file.close()
    d = await run_in_threadpool(extract, raw, file.filename or "")
    return {"text": packed(d["parts"]), "chars": d["chars"], "truncated": d["truncated"], "empty": d["empty"]}


def invoke(fn, data):
    if not gate.acquire(False):
        raise HTTPException(429, "已有分析正在运行，请稍后再试。")
    try:
        return fn(data)
    except ModelError as e:
        raise HTTPException(502, str(e)) from None
    finally:
        gate.release()


@app.post("/api/analyze")
async def analyze_bp(file: UploadFile):
    raw = await file.read(MAX_BYTES + 1)
    await file.close()
    d = await run_in_threadpool(extract, raw, file.filename or "")
    report = await run_in_threadpool(invoke, analyze, d["parts"])
    # Only the exact fixture has an accompanying fictional lab ledger.
    report["sample"] = raw == (ROOT / "public" / "sample.pdf").read_bytes()
    return report | {
        "id": "bp-" + uuid4().hex,
        "live": True,
        "file": Path(file.filename).name[:180],
        "created": int(time.time() * 1000),
        "chars": d["chars"],
        "truncated": d["truncated"],
        "text": packed(d["parts"]),
        "empty": d["empty"],
    }


@app.post("/api/analyze-local")
async def analyze_local(file: UploadFile):
    import re
    from extract import locate
    raw = await file.read(MAX_BYTES + 1)
    await file.close()
    d = await run_in_threadpool(extract, raw, file.filename or "")
    text = packed(d["parts"])
    def number(pattern):
        values = set(float(x) for x in re.findall(pattern, text))
        return next(iter(values)) if len(values) == 1 else None
    amount = number(r"融资\s*(\d+(?:\.\d+)?)\s*万元")
    share = number(r"出让\s*(\d+(?:\.\d+)?)\s*%")
    price = number(r"(?:年度软件费|软件年费)\s*(\d+(?:\.\d+)?)\s*万元")
    quoted = [locate(part["text"][:160], d["parts"]) for part in d["parts"][:3]]
    evidence = [x for x in quoted if x]
    team_lines = [line[:600] for line in text.splitlines() if re.search(r"创始|团队|CTO|CEO", line)]
    return {"id": "bp-" + uuid4().hex, "live": True, "offline": True,
        "file": Path(file.filename or "BP").name, "name": Path(file.filename or "BP").stem[:60],
        "model": "本机规则提取 · 未调用大模型", "created": int(time.time()*1000),
        "text": text, "chars": d["chars"], "truncated": d["truncated"], "empty": d["empty"],
        "deal": {"raise": amount, "share": share, "price": price}, "domain": "待确认", "stage": "未披露",
        "industry": "待人工确认", "product": "请查看提取原文", "business": "未评估",
        "team": "\n".join(team_lines[:4]) or "未披露具名创始团队",
        "financing": f"BP自述融资{amount or '未披露'}万元，出让{share or '未披露'}%",
        "summary": "本次仅在本机提取文本与明确数字；未判断项目质量、事实真实性或商业化概率。",
        "scores": [0]*6, "reasons": ["未评估：离线规则不生成主观评分。"]*6,
        "bull": "等待独立证据后评估。", "bear": "自述未经核验。", "catalyst": "请补充独立原始证据。",
        "science": [{"grade":"未披露", "body":"本机离线未评估，请查看原文。", "ask":"索取独立实验、基线、数据授权及交付记录。"}]*4,
        "findings": [{"title": "材料原文摘录", "body": x["quote"], "ref": i} for i,x in enumerate(evidence)],
        "evidence": evidence, "risks": [{"title":"事实尚未核验", "body":"文档中的表述只代表BP自述。", "level":"中"}],
        "questions": ["请提供具名创始人及公开职业主页。", "请提交原始实验、客户合同及流水。", "请说明收入确认口径及交付工时。"],
        "suggestions": ["还缺哪些证据？", "团队信息如何核验？", "退出回报需要多少客户？"], "procurement": None}


@app.post("/api/ask")
def query(q: Question):
    return invoke(ask, q)


app.mount("/", StaticFiles(directory=ROOT / "public", html=True), name="static")

if __name__ == "__main__":
    import requests

    if "--open" in sys.argv:
        try:
            check = requests.get(URL + "/api/health", timeout=0.8)
            if check.json().get("app") == "HengyanLocal":
                webbrowser.open(URL)
                sys.exit(0)
        except (requests.RequestException, ValueError):
            pass
        threading.Timer(1.1, lambda: webbrowser.open(URL)).start()
    print("Hengyan  " + URL + "  |  Ctrl+C to stop.", flush=True)
    uvicorn.run(app, host=BIND, port=PORT, access_log=False, log_level="warning")
