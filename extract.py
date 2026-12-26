"""Read visible document text without invoking Office or following document links."""

from io import BytesIO
from zipfile import ZipFile
from pathlib import Path
import re
import pymupdf
from defusedxml.ElementTree import fromstring

MAX_BYTES = 20 * 1024 * 1024
MAX_CHARS = 46000


class DocumentError(ValueError):
    pass


def clean(s):
    return re.sub(
        r"\n{3,}", "\n\n", re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", s)
    ).strip()


def plain(raw):
    for enc in (
        ["utf-16"]
        if raw[:2] in (b"\xff\xfe", b"\xfe\xff")
        else ["utf-8-sig", "gb18030"]
    ):
        try:
            text = raw.decode(enc)
        except UnicodeError:
            continue
        if "\x00" in text:
            break
        return clean(text)
    raise DocumentError("无法读取文本，请另存为 UTF-8 编码。")


def xml_parts(raw, kind):
    with ZipFile(BytesIO(raw)) as z:
        if (
            len(z.infolist()) > 5000
            or sum(f.file_size for f in z.infolist()) > 160 * 1024 * 1024
        ):
            raise DocumentError("文档解压后过大，请压缩图片或导出为 PDF。")
        slides = kind == "pptx"
        if slides:
            keys = sorted(
                [
                    n
                    for n in z.namelist()
                    if re.fullmatch(r"ppt/slides/slide\d+\.xml", n)
                ],
                key=lambda k: int(re.search(r"(\d+)\.xml", k)[1]),
            )
            # Resolve the visual order instead of relying on slide filenames after a reordering.
            if (
                "ppt/presentation.xml" in z.namelist()
                and "ppt/_rels/presentation.xml.rels" in z.namelist()
            ):
                rels = fromstring(z.read("ppt/_rels/presentation.xml.rels"))
                targets = {
                    r.get("Id"): r.get("Target", "").split("/")[-1] for r in rels
                }
                order = [
                    "ppt/slides/"
                    + targets.get(
                        next((v for k, v in e.attrib.items() if k.endswith("}id")), ""),
                        "",
                    )
                    for e in fromstring(z.read("ppt/presentation.xml")).iter()
                    if e.tag.endswith("}sldId")
                ]
                if order and all(n in keys for n in order):
                    keys = order
        else:
            keys = ["word/document.xml"]
        if not keys or len(keys) > 200:
            raise DocumentError("只支持最多 200 页的标准演示文稿。")
        for i, key in enumerate(keys, 1):
            if z.getinfo(key).file_size > 20 * 1024 * 1024:
                raise DocumentError("单页文字结构过大，请拆分后重试。")
            root = fromstring(z.read(key))
            lines = []
            for para in root.iter():
                if not para.tag.endswith("}p"):
                    continue
                text = clean(
                    "".join(n.text or "" for n in para.iter() if n.tag.endswith("}t"))
                )
                if text:
                    lines.append(text)
            if slides:
                yield f"第 {i} 张幻灯片", "\n".join(lines)
            else:
                for j, line in enumerate(lines, 1):
                    yield f"第 {j} 段", line


def parse(raw, filename):
    kind = Path(filename).suffix.lower().lstrip(".")
    if len(raw) > MAX_BYTES:
        raise DocumentError("文件过大，请选择 20 MB 以内的材料。")
    if not raw:
        raise DocumentError("文件为空，请重新选择。")
    items = []
    try:
        if kind == "pdf":
            with pymupdf.open(stream=raw, filetype="pdf") as d:
                if d.needs_pass:
                    raise DocumentError("PDF 已加密，请提供可读取的版本。")
                if not d.is_pdf or d.page_count > 200:
                    raise DocumentError("请提供不超过 200 页的 PDF。")
                for n, page in enumerate(d, 1):
                    text = clean(page.get_text("text", sort=True))
                    if len(text) > 400000:
                        raise DocumentError("单页文本过大，请拆分文件。")
                    items.append((f"第 {n} 页", text))
        elif kind in ("docx", "pptx"):
            items = list(xml_parts(raw, kind))
        elif kind in ("txt", "md"):
            items = [
                (f"第 {n} 行", s.strip())
                for n, s in enumerate(plain(raw).splitlines(), 1)
                if s.strip()
            ]
        else:
            raise DocumentError("请选择 PDF、DOCX、PPTX、TXT 或 Markdown 文件。")
    except DocumentError:
        raise
    except Exception:
        raise DocumentError(
            "文件解析失败，请检查格式、密码或导出为文字版 PDF。"
        ) from None
    parts = [{"source": k, "text": v} for k, v in items if v]
    total = sum(len(p["text"]) for p in parts)
    if total < 60:
        raise DocumentError(
            "提取到的文字不足 60 字。扫描件或纯图片请先做文字识别，或上传文字版 BP。"
        )
    # Keep both the opening and the financial appendices of long decks.
    shortened = total > MAX_CHARS or len(parts) > 1200
    if shortened:

        def take(seq, budget, limit):
            result = []
            for p in seq:
                if budget <= 0 or len(result) >= limit:
                    break
                result.append({"source": p["source"], "text": p["text"][:budget]})
                budget -= len(p["text"])
            return result

        a = take(parts, 32000, 850)
        b = take([dict(p, text=p["text"][::-1]) for p in reversed(parts)], 14000, 350)
        parts = a + [dict(p, text=p["text"][::-1]) for p in reversed(b)]
    return {
        "parts": parts,
        "chars": total,
        "truncated": shortened,
        "empty": len(items) - sum(bool(v) for _, v in items),
        "kind": kind,
    }


def packed(parts):
    return "\n".join("【" + p["source"] + "】" + p["text"] for p in parts)


def locate(quote, parts):
    """Require verbatim support except whitespace. Never trust page labels from the LLM."""
    needle = "".join(quote.split()).strip('“”"')
    if len(needle) < 6:
        return None
    for part in parts:
        if needle in "".join(part["text"].split()):
            return {"source": part["source"], "quote": quote.strip('“”" ')}
    return None
