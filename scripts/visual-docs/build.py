"""Qaway Visual Docs - construccion del manual completo.

Uso:
  python scripts/visual-docs/build.py --procedure biblioteca
  python scripts/visual-docs/build.py --procedure biblioteca --force
  python scripts/visual-docs/build.py --procedure biblioteca --video false
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import media
import render
import runner

BASE_DIR = Path(__file__).resolve().parent


def build(procedure_id: str, force: bool = False, video: bool | None = None) -> dict:
    run = runner.run(procedure_id, force=force, video=video)

    artifacts = render.render_all(procedure_id)

    out_dir = BASE_DIR / "output" / procedure_id
    mp4 = out_dir / "tutorial.mp4"
    video_result: dict = {"ok": True, "skipped": True, "reason": "sin cambios visuales"}
    if run["video_webm"] and (force or run["recaptured"] or not mp4.exists()):
        video_result = media.convert(procedure_id)
        if not video_result.get("ok"):
            video_result = {"ok": False, "error": video_result.get("error")}
    elif mp4.exists():
        video_result = {"ok": True, "skipped": True, "mp4": str(mp4)}

    manifest_path = out_dir / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    manifest["artifacts"] = {
        "manual_html": "manual.html",
        "manual_pdf": "manual.pdf",
        "manual_docx": "manual.docx",
        "video_mp4": "tutorial.mp4" if mp4.exists() else None,
        "captures_dir": "capturas",
    }
    manifest["artifacts"]["video"] = video_result
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    return {
        "ok": True,
        "procedure": procedure_id,
        "run": {k: run[k] for k in ("recaptured", "kept", "content_changed", "duration_s")},
        "artifacts": artifacts,
        "video": video_result,
        "session_manifest": str(manifest_path),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Genera el manual visual completo.")
    parser.add_argument("--procedure", required=True)
    parser.add_argument("--force", action="store_true", help="Recaptura todos los pasos.")
    parser.add_argument("--video", choices=["true", "false"])
    args = parser.parse_args()
    video = None if args.video is None else args.video == "true"
    result = build(args.procedure, force=args.force, video=video)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
