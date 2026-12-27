"""Package the built React app, sample BP and diagram into one file, without any API key."""

import base64
from pathlib import Path
import sys
import json
from research import build_result

P = Path(__file__).resolve().parent / "public"


def data(name, mime):
    return (
        "data:" + mime + ";base64," + base64.b64encode((P / name).read_bytes()).decode()
    )


def build(out):
    src = (P / "index.html").read_text(encoding="utf-8")
    js = (P / "main.js").read_text(encoding="utf-8")
    css = (P / "main.css").read_text(encoding="utf-8")
    variables = []
    for name, mime in [
        ("mark.svg", "image/svg+xml"),
        ("sample.pdf", "application/pdf"),
        ("architecture.svg", "image/svg+xml"),
        ("architecture.png", "image/png"),
    ]:
        token = "/" + name
        if token not in js:
            raise RuntimeError("Asset path changed: " + name)
        url = data(name, mime)
        alias = "__hyAsset" + str(len(variables))
        variables.append("const " + alias + '="' + url + '";')
        js = js.replace('"' + token + '"', alias)
        src = src.replace('"' + token + '"', '"' + url + '"')
    fixture = json.loads((P / 'evidence/case.json').read_text(encoding='utf-8'))
    result = build_result({'id':'lx','deal':{'raise':300,'share':10}},fixture)
    for source in result['sources']:
        path = source['url'].lstrip('/')
        source['url'] = data(path, 'text/plain;charset=utf-8')
    offline = {'id':'offline-case','status':'done','result':result,'steps':[
        {'title':'读取单文件教学证据包','detail':'由Python证据引擎在打包时计算并内嵌；未调用外部API。','time':result['created']},
        {'title':'载入13项Eval与财务复算','detail':'本单文件为证据引擎的离线快照；滑块由浏览器确定性重算。','time':result['created']}]}
    js = 'window.__HY_OFFLINE_RESEARCH__='+json.dumps(offline,ensure_ascii=False)+';' + "".join(variables) + js
    src = src.replace(
        '<link rel="stylesheet" href="/main.css">', "<style>" + css + "</style>"
    )
    src = src.replace('<script defer src="/main.js"></script>', "")
    src = src.replace(
        "</body>",
        "<script>" + js.replace("</script", r"<\/script") + "</script></body>",
    )
    src += (
        "<!-- "
        + (P / "main.js.LEGAL.txt").read_text(encoding="utf8").replace("--", "—")
        + " -->"
    )
    src = src.replace("<title>", "<title>离线演示 · ")
    out.write_text(src, encoding="utf-8")
    print(out.name, out.stat().st_size)


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else Path("衡研科技-离线演示.html"))
