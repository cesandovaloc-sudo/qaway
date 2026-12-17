"""E2E smoke spec (0 tokens): Ruta Docente -> Crear curso en Qaway Academy.

Uso:
  python src/pages/5-qaway-hub/3-academy/tests/e2e/teacher_create_course.py

Variables opcionales:
  ACADEMY_BASE_URL       (default: http://localhost:4100)
  ACADEMY_TEACHER_STATE  (default: scripts/visual-docs/auth/teacher.storageState.json)
  ACADEMY_TEACHER_EMAIL  (solo si aun no existe storageState)
  ACADEMY_TEACHER_PASS   (solo si aun no existe storageState)
"""
from __future__ import annotations

import os
import socket
import sys
import time
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parents[6]
E2E_HOME = Path.home() / ".qaway-e2e"
CREDENTIALS_FILE = E2E_HOME / "credentials.env"
BASE_URL = os.environ.get("ACADEMY_BASE_URL", "http://127.0.0.1:4100").rstrip("/")
STATE_PATH = Path(
    os.environ.get(
        "ACADEMY_TEACHER_STATE",
        str(E2E_HOME / "auth" / "academy-teacher.storageState.json"),
    )
)


def load_e2e_env() -> None:
    """Carga variables desde ~/.qaway-e2e/credentials.env sin sobrescribir env activo."""
    if not CREDENTIALS_FILE.is_file():
        return
    for raw in CREDENTIALS_FILE.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        os.environ.setdefault(key.strip(), val.strip())
EVIDENCE_DIR = (
    ROOT
    / "src"
    / "pages"
    / "5-qaway-hub"
    / "3-academy"
    / "docs"
    / "12-Pruebas_E2E"
    / "evidencias"
)


def launch_browser(p):
    """Usa Chromium de Playwright si existe; si no, Chrome/Edge del sistema."""
    for kwargs in (
        {"headless": True},
        {"headless": True, "channel": "chrome"},
        {"headless": True, "channel": "msedge"},
    ):
        try:
            return p.chromium.launch(**kwargs)
        except Exception:
            continue
    return p.chromium.launch(headless=True)


def check_server(base_url: str) -> None:
    parsed = urlparse(base_url)
    host = parsed.hostname or "127.0.0.1"
    port = parsed.port or (443 if parsed.scheme == "https" else 80)
    try:
        with socket.create_connection((host, port), timeout=2):
            return
    except OSError as exc:
        raise RuntimeError(
            f"Servidor local no accesible en {base_url} ({exc}). Inicia 'npm run dev' antes de ejecutar el E2E."
        ) from exc


def dismiss_cookie_banner(page) -> None:
    btn = page.get_by_role("button", name="Aceptar todas")
    if btn.count() > 0 and btn.first.is_visible():
        btn.first.click()
        page.wait_for_timeout(150)


def main() -> int:
    load_e2e_env()
    console_errors: list[str] = []
    page_errors: list[str] = []
    http_errors: list[str] = []
    current_step = "verificar-servidor"

    try:
        check_server(BASE_URL)
    except Exception as exc:
        print("E2E FAIL")
        print(f"  paso: {current_step}")
        print(f"  error: {exc}")
        return 1

    with sync_playwright() as p:
        browser = launch_browser(p)
        context_kwargs: dict = {"viewport": {"width": 1440, "height": 900}}
        if STATE_PATH.is_file():
            context_kwargs["storage_state"] = str(STATE_PATH)

        context = browser.new_context(**context_kwargs)
        page = context.new_page()
        page.on(
            "console",
            lambda msg: console_errors.append(msg.text)
            if msg.type == "error"
            else None,
        )
        page.on("pageerror", lambda err: page_errors.append(str(err)))
        page.on(
            "response",
            lambda res: http_errors.append(f"{res.status} {res.url}")
            if res.status >= 400 and "favicon" not in res.url
            else None,
        )

        try:
            # 1. Verificar sesión docente (o iniciar sesión una vez si hay credenciales)
            current_step = "abrir-cursos-docente"
            page.goto(f"{BASE_URL}/academy/app/docente/cursos", wait_until="domcontentloaded", timeout=30000)
            page.wait_for_function(
                "() => window.location.pathname.includes('/login') || window.location.pathname.includes('/acceso') || Boolean(document.querySelector('main h1, .academy-app-root h1'))",
                timeout=30000,
            )

            if "/login" in page.url or "/acceso" in page.url or "/auth" in page.url:
                email = os.environ.get("ACADEMY_TEACHER_EMAIL", "")
                password = os.environ.get("ACADEMY_TEACHER_PASS", "")
                if not email or not password:
                    raise RuntimeError(
                        f"Sin sesion activa en {STATE_PATH}. Ejecuta '.\\scripts\\e2e\\setup-qaway-e2e.ps1' en PowerShell para guardar ACADEMY_TEACHER_EMAIL y ACADEMY_TEACHER_PASS fuera del repo."
                    )
                current_step = "login-docente"
                page.locator('input[type="email"], input[name="email"]').first.fill(email)
                page.locator('input[type="password"], input[name="password"]').first.fill(password)
                page.locator('button[type="submit"]').first.click()
                page.wait_for_function(
                    "() => !window.location.pathname.includes('/login') && !window.location.pathname.includes('/acceso') && Boolean(document.querySelector('main h1, .academy-app-root h1'))",
                    timeout=30000,
                )
                dismiss_cookie_banner(page)
                STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
                context.storage_state(path=str(STATE_PATH))
                if "/docente/cursos" not in page.url:
                    page.goto(f"{BASE_URL}/academy/app/docente/cursos", wait_until="networkidle", timeout=30000)

            # 2. Ir a Nuevo curso
            current_step = "ir-a-nuevo-curso"
            new_btn = page.get_by_role("link", name="Nuevo curso").or_(
                page.get_by_role("button", name="Nuevo curso")
            )
            if new_btn.count() > 0:
                new_btn.first.click()
            else:
                page.goto(f"{BASE_URL}/academy/app/docente/cursos/nuevo", wait_until="networkidle", timeout=30000)

            page.wait_for_selector('input[name="title"]', timeout=20000)

            # 3. Completar formulario básico (CourseNew.tsx)
            current_step = "llenar-formulario-curso"
            stamp = int(time.time())
            title = f"Curso E2E Docente {stamp}"
            page.locator('input[name="title"]').fill(title)
            page.locator('textarea[name="description"]').fill(
                "Curso de validacion E2E automatizada para ruta docente."
            )

            # Seleccionar primera categoría disponible en AcademySelect
            cat_trigger = page.locator('[aria-label="Categoría del curso"]').first
            if cat_trigger.count() > 0:
                cat_trigger.click()
                first_option = page.locator('[role="option"], [role="listbox"] button').first
                if first_option.count() > 0:
                    first_option.click()

            # 4. Enviar y verificar redirección fuera de /nuevo
            current_step = "enviar-crear-curso"
            dismiss_cookie_banner(page)
            submit_btn = page.locator('button[type="submit"]')
            submit_btn.click()
            page.wait_for_function(
                "() => !window.location.pathname.endsWith('/cursos/nuevo')",
                timeout=30000,
            )

            if console_errors or page_errors or http_errors:
                raise RuntimeError("Se detectaron errores en consola/red durante el flujo.")

            print(f"E2E OK | Curso creado: {title} | URL final: {page.url}")
            return 0

        except Exception as exc:
            EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
            shot = EVIDENCE_DIR / f"fail-teacher-create-course-{current_step}.png"
            try:
                page.screenshot(path=str(shot), full_page=True)
            except Exception:
                pass
            print("E2E FAIL")
            print(f"  paso: {current_step}")
            print(f"  url: {page.url}")
            print(f"  error: {exc}")
            print(f"  screenshot: {shot}")
            if console_errors:
                print(f"  console_errors: {console_errors}")
            if page_errors:
                print(f"  page_errors: {page_errors}")
            if http_errors:
                print(f"  http_errors: {http_errors}")
            return 1
        finally:
            context.close()
            browser.close()


if __name__ == "__main__":
    sys.exit(main())
