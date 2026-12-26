"""Offline regression tests. Run from the repository root with python -m unittest discover -s tests."""

import unittest
from pathlib import Path
from unittest.mock import patch
from io import BytesIO
from zipfile import ZipFile
import engine
from extract import parse, locate, DocumentError, MAX_CHARS, packed


def office(files):
    out = BytesIO()
    with ZipFile(out, "w") as z:
        for k, v in files.items():
            z.writestr(k, v)
    return out.getvalue()


class LocalDocumentTest(unittest.TestCase):
    def test_pdf(self):
        p = parse(Path("public/sample.pdf").read_bytes(), "file.PDF")
        self.assertEqual(len(p["parts"]), 4)
        self.assertEqual(locate("首次库仑效率提升50%", p["parts"]), None)
        self.assertEqual(
            locate("初筛命中率从20%提升到40%", p["parts"])["source"], "第 2 页"
        )
        self.assertEqual(locate("年度软件费20万元", p["parts"])["source"], "第 3 页")

    def test_docx(self):
        para = "<w:p><w:r><w:t>预审问题与证据链</w:t></w:r></w:p>"
        doc = office(
            {
                "word/document.xml": '<w:document xmlns:w="urn:word">'
                + para * 11
                + "</w:document>"
            }
        )
        p = parse(doc, "a.docx")
        self.assertEqual(
            p["parts"][8], {"source": "第 9 段", "text": "预审问题与证据链"}
        )

    def test_pptx_order(self):
        slides = {
            "ppt/slides/slide" + str(i) + ".xml": '<a:p xmlns:a="urn:p"><a:t>'
            + str(i)
            + "气象模型跨站点检验" * 6
            + "</a:t></a:p>"
            for i in (1, 2)
        }
        slides["ppt/presentation.xml"] = (
            '<p:pres xmlns:p="p" xmlns:r="r"><p:sldId r:id="r2"/><p:sldId r:id="r1"/></p:pres>'
        )
        slides["ppt/_rels/presentation.xml.rels"] = (
            '<rels><rel Id="r1" Target="slides/slide1.xml"/><rel Id="r2" Target="slides/slide2.xml"/></rels>'
        )
        p = parse(office(slides), "b.pptx")
        self.assertTrue(p["parts"][0]["text"].startswith("2"))
        self.assertEqual(p["parts"][1]["source"], "第 2 张幻灯片")

    def test_encodings_and_limit(self):
        for encoding in ("utf8", "utf-16", "gb18030"):
            doc = parse(("项目摘要和试验结果" * 12).encode(encoding), "bp.txt")
            self.assertIn("试验结果", packed(doc["parts"]))
        doc = parse(("开头" + "研" * 56000 + "末尾").encode(), "bp.md")
        self.assertTrue(doc["truncated"])
        self.assertEqual(sum(len(p["text"]) for p in doc["parts"]), MAX_CHARS)
        self.assertTrue(packed(doc["parts"]).endswith("末尾"))

    def test_bad_files(self):
        for contents, name in [
            (b"", "e.txt"),
            (b"broken", "a.pdf"),
            (b"abcd", "n.txt"),
            (b"0" * 100, "x.exe"),
            (b"bad", "f.docx"),
        ]:
            with self.assertRaises(DocumentError):
                parse(contents, name)


class ModelTest(unittest.TestCase):
    def test_no_key(self):
        with (
            patch.dict("os.environ", {"DEEPSEEK_API_KEY": ""}),
            self.assertRaises(engine.ModelError),
        ):
            engine.completion([])

    def test_json_retry_limit(self):
        with patch.object(engine, "completion", return_value=" ") as fn:
            with self.assertRaises(engine.ModelError):
                engine.analyze([{"source": "第 1 页", "text": "不完整响应"}])
            self.assertEqual(fn.call_count, 2)

    def test_verbatim(self):
        parts = parse(Path("public/sample.pdf").read_bytes(), "test.pdf")["parts"]

        class Example:
            def model_dump(self, **opts):
                return {
                    "name": "砺芯科技",
                    "deal": {"price": None},
                    "procurement": [1, 2, 3],
                    "findings": [
                        {"quote": "年度软件费20万元"},
                        {"quote": "一定能达到100倍回报"},
                    ],
                }

        out = engine.process(Example(), parts)
        self.assertEqual([f["ref"] for f in out["findings"]], [0, -1])
        self.assertEqual(out["deal"]["price"], 20)
        self.assertIsNone(out["procurement"])


if __name__ == "__main__":
    unittest.main()
