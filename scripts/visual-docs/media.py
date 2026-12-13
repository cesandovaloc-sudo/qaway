"""Conversion de video WEBM (Playwright) a MP4 (FFmpeg)."""
from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = BASE_DIR / "output"


def ffmpeg_path() -> str | None:
    return shutil.which("ffmpeg")


def convert(procedure_id: str, webm_name: str = "raw-run.webm", mp4_name: str = "tutorial.mp4") -> dict:
    out_dir = OUTPUT_DIR / procedure_id
    source = out_dir / webm_name
    target = out_dir / mp4_name
    if not source.exists():
        return {"ok": False, "error": f"No existe {source.name}; ejecuta el procedimiento con video."}

    binary = ffmpeg_path()
    if not binary:
        return {"ok": False, "error": "FFmpeg no esta en PATH."}

    command = [
        binary, "-y", "-loglevel", "error",
        "-i", str(source),
        "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=30",
        "-c:v", "libx264", "-preset", "medium", "-crf", "23",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        str(target),
    ]
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode != 0:
        return {"ok": False, "error": result.stderr.strip() or "FFmpeg fallo."}
    return {"ok": True, "mp4": str(target), "size_bytes": target.stat().st_size}
