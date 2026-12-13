"""Render del manual: HTML (Jinja2), PDF (Playwright) y DOCX (python-docx)."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

from docx import Document
from docx.shared import Cm, Pt
from jinja2 import Environment, FileSystemLoader, select_autoescape
from playwright.sync_api import sync_playwright

BASE_DIR = Path(__file__).resolve().parent
TEMPLATES_DIR = BASE_DIR / "templates"
OUTPUT_DIR = BASE_DIR / "output"


def _manifest(procedure_id: str) -> dict:
    path = OUTPUT_DIR / procedure_id / "manifest.json"
    if not path.exists():
        raise FileNotFoundError("Falta manifest.json. Ejecuta el procedimiento primero.")
    return json.loads(path.read_text(encoding="utf-8"))


def render_html(procedure_id: str) -> Path:
    manifest = _manifest(procedure_id)
    out_dir = OUTPUT_DIR / procedure_id
    env = Environment(
        loader=FileSystemLoader(str(TEMPLATES_DIR)),
        autoescape=select_autoescape(["html"]),
    )
    template = env.get_template("manual.html.j2")
    html = template.render(
        procedure=manifest["procedure"],
        steps=manifest["steps"],
        generated_at=datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
    )
    target = out_dir / "manual.html"
    target.write_text(html, encoding="utf-8")
    return target


def render_pdf(procedure_id: str) -> Path:
    html_path = render_html(procedure_id)
    target = OUTPUT_DIR / procedure_id / "manual.pdf"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page()
        page.goto(html_path.resolve().as_uri(), wait_until="load")
        page.emulate_media(media="print")
        page.pdf(
            path=str(target),
            format="A4",
            print_background=True,
            margin={"top": "16mm", "bottom": "16mm", "left": "14mm", "right": "14mm"},
        )
        browser.close()
    return target


def render_docx(procedure_id: str) -> Path:
    manifest = _manifest(procedure_id)
    procedure = manifest["procedure"]
    out_dir = OUTPUT_DIR / procedure_id
    target = out_dir / "manual.docx"

    document = Document()
    document.styles["Normal"].font.name = "Calibri"
    document.styles["Normal"].font.size = Pt(11)

    document.add_heading(procedure["name"], level=0)
    info = document.add_paragraph()
    info.add_run(f"{procedure['app']} · {procedure['module']}\n").bold = True
    info.add_run(procedure["objective"])

    for step in manifest["steps"]:
        document.add_heading(f"{step['id']}. {step['title']}", level=1)
        document.add_paragraph(step["description"])
        image_path = out_dir / step["capture"]
        if image_path.exists():
            document.add_picture(str(image_path), width=Cm(16.5))
        document.add_paragraph()

    document.save(str(target))
    return target


def render_all(procedure_id: str) -> dict:
    return {
        "html": str(render_html(procedure_id)),
        "pdf": str(render_pdf(procedure_id)),
        "docx": str(render_docx(procedure_id)),
    }
