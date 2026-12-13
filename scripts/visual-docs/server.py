"""Qaway Visual Docs - interfaz local (stdlib, sin dependencias nuevas).

  python scripts/visual-docs/server.py
  http://127.0.0.1:4321

API consumida por la app React del Hub a traves del proxy de desarrollo
`/__local/visual-docs` (ver vite.config.js). El servidor solo escucha en
127.0.0.1 y no ejecuta comandos del cliente: `run` siempre llama a build.py
con un id de procedimiento validado.
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

import runner

BASE_DIR = Path(__file__).resolve().parent
UI_DIR = BASE_DIR / "ui"
OUTPUT_DIR = BASE_DIR / "output"
TEMPLATES_DIR = BASE_DIR / "templates"
PORT = 4321

SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,48}$")
ACTIONS = {"goto", "fill", "click", "press"}
STEP_FIELDS = ("title", "description", "selector", "value", "action")
ARTIFACT_FILES = (
    ("html", "manual.html"),
    ("pdf", "manual.pdf"),
    ("docx", "manual.docx"),
    ("mp4", "tutorial.mp4"),
)
CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".png": "image/png",
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".mp4": "video/mp4",
    ".json": "application/json; charset=utf-8",
    ".webm": "video/webm",
}


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def file_meta(path: Path) -> dict | None:
    if not path.is_file():
        return None
    stat = path.stat()
    return {
        "bytes": stat.st_size,
        "modified": datetime.fromtimestamp(stat.st_mtime, timezone.utc).replace(microsecond=0).isoformat(),
    }


def valid_id(raw: object) -> str:
    procedure_id = str(raw or "").strip()
    if not SLUG_RE.match(procedure_id):
        raise ValueError("Identificador invalido: usa minusculas, numeros, guion o guion bajo.")
    return procedure_id


def procedure_state(procedure_id: str) -> dict:
    procedure = runner.load_procedure(procedure_id)
    manifest = runner.load_manifest(procedure_id)
    out_dir = runner.procedure_dir(procedure_id)
    plan = runner.plan(procedure_id)

    artifacts = {}
    files = {}
    for key, name in ARTIFACT_FILES:
        path = out_dir / name
        artifacts[key] = f"/output/{procedure_id}/{name}" if path.is_file() else None
        files[key] = file_meta(path)

    captures_dir = out_dir / "capturas"
    manifest_steps = {step["id"]: step for step in (manifest or {}).get("steps", [])}
    captures = []
    for step in procedure.get("steps", []):
        name = f"{step['id']}.png"
        path = captures_dir / name
        saved = manifest_steps.get(step["id"], {})
        captures.append(
            {
                "id": step["id"],
                "title": step["title"],
                "description": step.get("description", ""),
                "url": f"/output/{procedure_id}/capturas/{name}" if path.is_file() else None,
                "status": saved.get("status"),
                "captured_at": saved.get("captured_at"),
                "files": file_meta(path),
            }
        )

    if not procedure.get("steps"):
        status = "sin pasos"
    elif plan["pending"]:
        status = "captura pendiente"
    elif plan["content_changed"]:
        status = "texto pendiente"
    elif manifest:
        status = "al dia"
    else:
        status = "sin generar"

    return {
        "procedure": procedure,
        "manifest": manifest,
        "pending": plan["pending"],
        "content_changed": plan["content_changed"],
        "artifacts": artifacts,
        "files": files,
        "captures": captures,
        "status": status,
    }


def list_state() -> dict:
    procedures = []
    for path in sorted(runner.PROCEDURES_DIR.glob("*.json")):
        try:
            procedures.append(procedure_state(path.stem))
        except Exception as error:  # noqa: BLE001 - la UI debe seguir viva
            procedures.append({"procedure": {"id": path.stem, "name": path.stem}, "error": str(error)})

    templates = []
    for path in sorted(TEMPLATES_DIR.glob("*")):
        meta = file_meta(path)
        if meta:
            templates.append({"name": path.name, "files": meta})

    return {
        "ok": True,
        "procedures": procedures,
        "templates": templates,
        "engine": {
            "python": sys.version.split()[0],
            "ffmpeg": shutil.which("ffmpeg") is not None,
            "output_dir": str(OUTPUT_DIR.relative_to(BASE_DIR)),
            "procedures": len(procedures),
            "checked_at": utc_now(),
        },
    }


def _coerce_viewport(raw: object) -> dict:
    current = raw if isinstance(raw, dict) else {}
    width = int(current.get("width") or 1440)
    height = int(current.get("height") or 900)
    return {"width": max(800, min(2560, width)), "height": max(600, min(1600, height))}


def save_procedure(payload: dict) -> dict:
    procedure_id = valid_id(payload.get("id"))
    path = runner.PROCEDURES_DIR / f"{procedure_id}.json"

    if path.exists():
        procedure = json.loads(path.read_text(encoding="utf-8"))
    elif payload.get("create"):
        procedure = {
            "id": procedure_id,
            "app": "",
            "module": "",
            "name": "",
            "objective": "",
            "base_url": "http://127.0.0.1:4100",
            "viewport": {"width": 1440, "height": 900},
            "video": True,
            "steps": [],
        }
    else:
        raise FileNotFoundError(f"No existe el procedimiento: {path.name}")

    for field in ("app", "module", "name", "objective", "base_url"):
        if field in payload:
            procedure[field] = str(payload.get(field) or "").strip()
    if "video" in payload:
        procedure["video"] = bool(payload["video"])
    if "viewport" in payload:
        procedure["viewport"] = _coerce_viewport(payload["viewport"])

    edits = {step["id"]: step for step in payload.get("steps", []) if isinstance(step, dict) and step.get("id")}
    for step in procedure.get("steps", []):
        change = edits.get(step["id"])
        if not change:
            continue
        for field in STEP_FIELDS:
            if field not in change:
                continue
            value = str(change[field])
            if field == "action" and value not in ACTIONS:
                raise ValueError(f"Accion no soportada: {value}")
            step[field] = value

    path.write_text(json.dumps(procedure, ensure_ascii=False, indent=2), encoding="utf-8")
    return procedure_state(procedure_id)


def run_build(payload: dict) -> dict:
    procedure_id = valid_id(payload.get("id"))
    procedure = runner.load_procedure(procedure_id)
    if not procedure.get("steps"):
        return {"ok": False, "error": "El procedimiento no tiene pasos. Añadir pasos queda pendiente en esta integración."}

    command = [sys.executable, str(BASE_DIR / "build.py"), "--procedure", procedure_id]
    if payload.get("force"):
        command.append("--force")
    result = subprocess.run(command, capture_output=True, text=True, timeout=900)
    stdout = result.stdout.strip()
    parsed = None
    if "{" in stdout:
        try:
            parsed = json.loads(stdout[stdout.index("{") :])
        except json.JSONDecodeError:
            parsed = None
    return {
        "ok": result.returncode == 0,
        "exit_code": result.returncode,
        "result": parsed,
        "log": stdout[-4000:],
        "error": result.stderr.strip()[-2000:],
    }


def docx_preview(procedure_id: str) -> dict:
    """Lee el DOCX generado para mostrarlo en la interfaz (solo lectura)."""
    target = runner.procedure_dir(procedure_id) / "manual.docx"
    if not target.is_file():
        raise FileNotFoundError("Todavia no existe manual.docx para este procedimiento.")
    from docx import Document  # import perezoso: la UI funciona aunque falte python-docx

    document = Document(str(target))
    blocks = [
        {"style": paragraph.style.name, "text": paragraph.text.strip()}
        for paragraph in document.paragraphs
        if paragraph.text.strip()
    ]
    return {
        "ok": True,
        "procedure": procedure_id,
        "blocks": blocks,
        "images": len(document.inline_shapes),
        "files": file_meta(target),
    }


def safe_output_path(raw: str) -> Path | None:
    relative = unquote(raw).lstrip("/")
    candidate = (OUTPUT_DIR / relative).resolve()
    try:
        candidate.relative_to(OUTPUT_DIR.resolve())
    except ValueError:
        return None
    return candidate if candidate.is_file() else None


def parse_range(header: str, size: int) -> tuple[int, int] | None:
    match = re.match(r"^bytes=(\d*)-(\d*)$", header.strip())
    if not match:
        return None
    start_raw, end_raw = match.groups()
    if start_raw == "" and end_raw == "":
        return None
    if start_raw == "":
        length = int(end_raw)
        return max(0, size - length), size - 1
    start = int(start_raw)
    end = int(end_raw) if end_raw else size - 1
    if start >= size:
        return None
    return start, min(end, size - 1)


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):  # silencio en consola
        pass

    def _send(self, status: int, body: bytes, content_type: str, extra: dict | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for key, value in (extra or {}).items():
            self.send_header(key, value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _json(self, status: int, payload: dict) -> None:
        self._send(status, json.dumps(payload, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8")

    def _send_file(self, target: Path) -> None:
        suffix = target.suffix.lower()
        content_type = CONTENT_TYPES.get(suffix, "application/octet-stream")
        size = target.stat().st_size
        header = self.headers.get("Range")
        if header and suffix in (".mp4", ".pdf", ".webm"):
            window = parse_range(header, size)
            if window:
                start, end = window
                with target.open("rb") as handle:
                    handle.seek(start)
                    body = handle.read(end - start + 1)
                return self._send(
                    206,
                    body,
                    content_type,
                    {
                        "Content-Range": f"bytes {start}-{end}/{size}",
                        "Accept-Ranges": "bytes",
                    },
                )
        self._send(200, target.read_bytes(), content_type, {"Accept-Ranges": "bytes"})

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        route = parsed.path
        if route == "/":
            return self._send(200, (UI_DIR / "index.html").read_bytes(), "text/html; charset=utf-8")
        if route.startswith("/ui/"):
            target = (UI_DIR / route.removeprefix("/ui/")).resolve()
            if target.is_file() and UI_DIR.resolve() in target.parents:
                content_type = {
                    ".css": "text/css; charset=utf-8",
                    ".js": "application/javascript; charset=utf-8",
                }.get(target.suffix, "application/octet-stream")
                return self._send(200, target.read_bytes(), content_type)
            return self._send(404, b"no encontrado", "text/plain")
        if route == "/api/state":
            return self._json(200, list_state())
        if route == "/api/docx-preview":
            procedure_id = (parse_qs(parsed.query).get("procedure") or [""])[0]
            try:
                return self._json(200, docx_preview(valid_id(procedure_id)))
            except FileNotFoundError as error:
                return self._json(404, {"ok": False, "error": str(error)})
            except Exception as error:  # noqa: BLE001
                return self._json(500, {"ok": False, "error": str(error)})
        if route.startswith("/output/"):
            target = safe_output_path(route.removeprefix("/output/"))
            if not target:
                return self._send(404, b"no encontrado", "text/plain")
            return self._send_file(target)
        return self._send(404, b"no encontrado", "text/plain")

    def do_POST(self) -> None:  # noqa: N802
        route = urlparse(self.path).path
        length = int(self.headers.get("Content-Length") or 0)
        try:
            payload = json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            return self._json(400, {"ok": False, "error": "JSON invalido"})
        try:
            if route == "/api/save":
                return self._json(200, {"ok": True, "state": save_procedure(payload)})
            if route == "/api/run":
                return self._json(200, run_build(payload))
        except FileNotFoundError as error:
            return self._json(404, {"ok": False, "error": str(error)})
        except ValueError as error:
            return self._json(400, {"ok": False, "error": str(error)})
        except Exception as error:  # noqa: BLE001
            return self._json(500, {"ok": False, "error": str(error)})
        return self._json(404, {"ok": False, "error": "ruta no encontrada"})


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Qaway Visual Docs -> http://127.0.0.1:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.shutdown()


if __name__ == "__main__":
    main()
