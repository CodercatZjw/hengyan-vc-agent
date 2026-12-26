"""Hengyan local demo. Run with python server.py. No document storage on server."""

from pathlib import Path
import sys, time, webbrowser, threading
from uuid import uuid4
from fastapi import FastAPI, HTTPException, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.concurrency import run_in_threadpool
import uvicorn
from engine import analyze, ask, Question, configured, ModelError, MODEL
from extract import parse, packed, MAX_BYTES, DocumentError

PORT = 8765
URL = f"http://127.0.0.1:{PORT}"
ROOT = Path(__file__).resolve().parent
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
valid_hosts = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}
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
    if host not in valid_hosts or (origin and origin != "http://" + host):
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
    return {"app": "HengyanLocal", "configured": configured(), "model": MODEL}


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
    uvicorn.run(app, host="127.0.0.1", port=PORT, access_log=False, log_level="warning")
