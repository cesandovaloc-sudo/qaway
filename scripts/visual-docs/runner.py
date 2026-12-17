"""
Qaway Visual Docs - runner local.

Ejecuta un procedimiento definido en JSON con Playwright, captura cada paso y
mantiene un manifest con hashes para actualizacion incremental.

Sin APIs de IA, sin tokens, sin servicios externos.
"""
from __future__ import annotations

import hashlib
import json
import shutil
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE_DIR = Path(__file__).resolve().parent
PROCEDURES_DIR = BASE_DIR / "procedures"
OUTPUT_DIR = BASE_DIR / "output"

CURSOR_CSS = """
#vd-cursor{position:fixed;z-index:2147483647;width:16px;height:16px;margin:-8px 0 0 -8px;
  border-radius:50%;background:rgba(216,255,62,.95);border:2px solid #0E0E11;
  box-shadow:0 0 0 4px rgba(216,255,62,.25);pointer-events:none;transition:transform .1s linear}
.vd-hl{position:fixed;z-index:2147483646;border:3px solid #FE6612;border-radius:10px;
  box-shadow:0 0 0 4px rgba(254,102,18,.22);pointer-events:none}
"""

CURSOR_INIT = """
(() => {
  const mount = () => {
    if (document.getElementById('vd-cursor')) return;
    const style = document.createElement('style');
    style.textContent = %s;
    document.head.appendChild(style);
    const dot = document.createElement('div');
    dot.id = 'vd-cursor';
    document.body.appendChild(dot);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
  window.__vdMoveCursor = (x, y) => {
    mount();
    const dot = document.getElementById('vd-cursor');
    if (dot) dot.style.transform = `translate(${x}px, ${y}px)`;
  };
  window.__vdHighlight = (x, y, w, h, label) => {
    document.querySelectorAll('.vd-hl').forEach((n) => n.remove());
    const box = document.createElement('div');
    box.className = 'vd-hl';
    box.style.left = `${x - 6}px`;
    box.style.top = `${y - 6}px`;
    box.style.width = `${w + 12}px`;
    box.style.height = `${h + 12}px`;
    document.body.appendChild(box);
    if (label) {
      const tag = document.createElement('div');
      tag.className = 'vd-hl';
      tag.style.left = `${x - 6}px`;
      tag.style.top = `${Math.max(4, y - 34)}px`;
      tag.style.width = 'auto';
      tag.style.height = 'auto';
      tag.style.padding = '3px 8px';
      tag.style.font = '600 12px/1.4 system-ui, sans-serif';
      tag.style.color = '#0E0E11';
      tag.style.background = '#FE6612';
      tag.style.border = '0';
      tag.style.borderRadius = '6px';
      tag.textContent = label;
      document.body.appendChild(tag);
    }
  };
  window.__vdClearHighlight = () => {
    document.querySelectorAll('.vd-hl').forEach((n) => n.remove());
  };
})();
""" % json.dumps(CURSOR_CSS)


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def sha1(payload: str) -> str:
    return hashlib.sha1(payload.encode("utf-8")).hexdigest()[:16]


def flow_signature(step: dict) -> str:
    """Huella del comportamiento visual del paso (accion, destino, espera)."""
    return sha1(
        json.dumps(
            {
                "action": step.get("action"),
                "url": step.get("url"),
                "selector": step.get("selector"),
                "value": step.get("value"),
                "wait_for": step.get("wait_for"),
            },
            sort_keys=True,
        )
    )


def content_signature(step: dict) -> str:
    """Huella del texto que se muestra en el manual (no exige recaptura)."""
    return sha1(
        json.dumps(
            {
                "title": step.get("title"),
                "description": step.get("description"),
                "highlight": step.get("highlight"),
            },
            sort_keys=True,
        )
    )


def load_procedure(procedure_id: str) -> dict:
    path = PROCEDURES_DIR / f"{procedure_id}.json"
    if not path.exists():
        raise FileNotFoundError(f"No existe el procedimiento: {path}")
    return json.loads(path.read_text(encoding="utf-8"))


def procedure_dir(procedure_id: str) -> Path:
    return OUTPUT_DIR / procedure_id


def load_manifest(procedure_id: str) -> dict | None:
    path = procedure_dir(procedure_id) / "manifest.json"
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return None


def _move_cursor(page, x: float, y: float) -> None:
    try:
        page.evaluate("([x, y]) => window.__vdMoveCursor(x, y)", [x, y])
    except Exception:
        pass
    page.mouse.move(x, y, steps=18)
    page.wait_for_timeout(250)


def _annotate(page, selector: str, label: str) -> None:
    if not selector:
        return
    try:
        locator = page.locator(selector).first
        box = locator.bounding_box()
        if not box:
            return
        _move_cursor(page, box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.evaluate(
            "([x, y, w, h, label]) => window.__vdHighlight(x, y, w, h, label)",
            [box["x"], box["y"], box["width"], box["height"], label],
        )
        page.wait_for_timeout(350)
    except Exception:
        pass


def _run_step(page, step: dict, base_url: str) -> None:
    action = step.get("action")
    selector = step.get("selector") or ""
    wait_ms = int(step.get("wait_ms") or 600)

    if action == "goto":
        page.goto(f"{base_url}{step.get('url', '/')}", wait_until="load", timeout=45000)
        if step.get("wait_for"):
            page.wait_for_selector(step["wait_for"], timeout=30000)
    elif action == "fill":
        locator = page.locator(selector).first
        locator.wait_for(state="visible", timeout=30000)
        box = locator.bounding_box()
        if box:
            _move_cursor(page, box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        locator.click()
        locator.fill(str(step.get("value") or ""))
    elif action == "click":
        locator = page.locator(selector).first
        locator.wait_for(state="visible", timeout=30000)
        box = locator.bounding_box()
        if box:
            _move_cursor(page, box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        locator.click()
    elif action == "press":
        page.keyboard.press(str(step.get("value") or "Enter"))
    else:
        raise ValueError(f"Accion no soportada en el paso {step.get('id')}: {action}")

    if step.get("wait_for") and action != "goto":
        page.wait_for_selector(step["wait_for"], timeout=30000)
    page.wait_for_timeout(wait_ms)


def run(procedure_id: str, force: bool = False, video: bool | None = None) -> dict:
    """Ejecuta el procedimiento y devuelve un resumen del run."""
    procedure = load_procedure(procedure_id)
    out_dir = procedure_dir(procedure_id)
    captures_dir = out_dir / "capturas"
    captures_dir.mkdir(parents=True, exist_ok=True)

    previous = load_manifest(procedure_id)
    prev_steps = {s["id"]: s for s in (previous or {}).get("steps", [])}

    steps = procedure["steps"]
    # Primer paso que necesita recaptura: cambio de flujo o captura ausente.
    break_index = len(steps)
    reasons: dict[str, str] = {}
    for index, step in enumerate(steps):
        capture = captures_dir / f"{step['id']}.png"
        prev = prev_steps.get(step["id"])
        if force:
            break_index = min(break_index, 0)
            reasons[step["id"]] = "recaptura forzada"
            continue
        if not prev or not capture.exists():
            break_index = min(break_index, index)
            reasons[step["id"]] = "sin captura previa"
            continue
        if prev.get("flow_sha") != flow_signature(step):
            break_index = min(break_index, index)
            reasons[step["id"]] = "cambio de flujo (accion/selector)"
            continue
        if index > break_index:
            reasons[step["id"]] = "depende de un paso anterior recapturado"

    content_changed = [
        step["id"]
        for step in steps
        if prev_steps.get(step["id"], {}).get("content_sha") != content_signature(step)
    ]

    recapture_ids = [s["id"] for s in steps[break_index:]]
    needs_video = force or bool(recapture_ids) or video is True
    if video is False:
        needs_video = False

    base_url = procedure.get("base_url", "http://127.0.0.1:4100").rstrip("/")
    viewport = procedure.get("viewport") or {"width": 1440, "height": 900}
    started = time.time()
    video_tmp = Path(tempfile.mkdtemp(prefix="vd-video-"))
    webm_path = None

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        context_args: dict = {"viewport": viewport, "device_scale_factor": 1}
        raw_state = procedure.get("storage_state")
        if raw_state:
            state_path = (BASE_DIR / str(raw_state)).resolve()
            if not state_path.is_relative_to(BASE_DIR):
                raise ValueError(f"storage_state fuera de visual-docs: {raw_state}")
            if not state_path.is_file():
                raise FileNotFoundError(
                    f"No existe storage_state '{state_path}'. Genera primero la sesion de Playwright."
                )
            context_args["storage_state"] = str(state_path)
        if needs_video:
            context_args["record_video_dir"] = str(video_tmp)
            context_args["record_video_size"] = viewport
        context = browser.new_context(**context_args)
        context.add_init_script(CURSOR_INIT)
        # El banner de cookies es ruido para el manual y no forma parte del flujo.
        context.add_init_script(
            "try { localStorage.setItem('qaway_cookie_consent', 'declined') } catch (e) {}"
        )
        page = context.new_page()
        try:
            for step in steps:
                should_capture = step["id"] in recapture_ids
                highlight = step.get("highlight") or step.get("selector") or ""
                if should_capture and step.get("action") != "goto":
                    _annotate(page, highlight, step["title"])
                _run_step(page, step, base_url)
                if should_capture:
                    if step.get("action") == "goto":
                        _annotate(page, highlight, step["title"])
                    page.screenshot(path=str(captures_dir / f"{step['id']}.png"))
                    page.evaluate("() => window.__vdClearHighlight && window.__vdClearHighlight()")
                page.wait_for_timeout(150)
        finally:
            context.close()
            if needs_video:
                try:
                    candidate = Path(page.video.path())
                    if candidate.exists():
                        webm_path = candidate
                except Exception:
                    webm_path = None
            browser.close()

    by_id = {s["id"]: s for s in steps}
    manifest_steps = []
    for step in steps:
        capture = captures_dir / f"{step["id"]}.png"
        prev = prev_steps.get(step["id"], {})
        recaptured = step["id"] in recapture_ids
        manifest_steps.append(
            {
                "id": step["id"],
                "title": step["title"],
                "description": step["description"],
                "action": step["action"],
                "url": step.get("url", ""),
                "selector": step.get("selector", ""),
                "value": step.get("value", ""),
                "capture": f"capturas/{step['id']}.png",
                "flow_sha": flow_signature(step),
                "content_sha": content_signature(step),
                "captured_at": utc_now() if recaptured else prev.get("captured_at"),
                "status": "recaptured" if recaptured else "kept",
                "reason": reasons.get(step["id"], ""),
                "width": viewport["width"],
                "height": viewport["height"],
            }
        )

    duration = round(time.time() - started, 1)
    manifest = {
        "procedure": {
            "id": procedure["id"],
            "app": procedure["app"],
            "module": procedure["module"],
            "name": procedure["name"],
            "objective": procedure["objective"],
        },
        "last_run": {
            "at": utc_now(),
            "duration_s": duration,
            "recaptured": recapture_ids,
            "kept": [s["id"] for s in steps if s["id"] not in recapture_ids],
            "content_changed": content_changed,
            "video_regenerated": bool(needs_video),
            "force": force,
        },
        "steps": manifest_steps,
    }
    (out_dir / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    if webm_path and webm_path.exists():
        shutil.copyfile(webm_path, out_dir / "raw-run.webm")
    shutil.rmtree(video_tmp, ignore_errors=True)

    return {
        "ok": True,
        "procedure": procedure_id,
        "recaptured": recapture_ids,
        "kept": manifest["last_run"]["kept"],
        "content_changed": content_changed,
        "video_webm": str(out_dir / "raw-run.webm") if (out_dir / "raw-run.webm").exists() else None,
        "manifest": manifest,
        "duration_s": duration,
    }


def plan(procedure_id: str) -> dict:
    """Calcula que pasos necesitan recaptura sin abrir el navegador."""
    procedure = load_procedure(procedure_id)
    previous = load_manifest(procedure_id)
    prev_steps = {s["id"]: s for s in (previous or {}).get("steps", [])}
    captures_dir = procedure_dir(procedure_id) / "capturas"
    pending = []
    content = []
    for step in procedure["steps"]:
        prev = prev_steps.get(step["id"])
        capture = captures_dir / f"{step['id']}.png"
        if not prev or not capture.exists():
            pending.append({"id": step["id"], "reason": "sin captura previa"})
        elif prev.get("flow_sha") != flow_signature(step):
            pending.append({"id": step["id"], "reason": "cambio de flujo"})
        if prev and prev.get("content_sha") != content_signature(step):
            content.append(step["id"])
    return {"ok": True, "pending": pending, "content_changed": content}
