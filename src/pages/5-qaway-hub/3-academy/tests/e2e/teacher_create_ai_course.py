#!/usr/bin/env python3
"""E2E ruta docente: crear curso 'Agentes de IA' completo (modulo, 2 lecciones, videos, transcripciones, 5 PDFs, tareas y quizzes)."""

from __future__ import annotations

import os
import socket
import sys
import time
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("QAWAY_E2E_BASE_URL", "http://127.0.0.1:4100").rstrip("/")
REPO_ROOT = Path(__file__).resolve().parents[6]
VAULT_ENV = Path(os.environ.get("QAWAY_E2E_ENV", str(Path.home() / ".qaway-e2e" / "credentials.env")))
STATE_PATH = Path(
    os.environ.get("QAWAY_E2E_TEACHER_STATE", str(Path.home() / ".qaway-e2e" / "auth" / "academy-teacher.storageState.json"))
)
EVIDENCE_DIR = REPO_ROOT / "src/pages/5-qaway-hub/3-academy/docs/12-Pruebas_E2E/evidencias"

PDF_DIR = Path(r"C:\LEO\EMPRESAS\QAWAY\2- TEORÍA Y CURSOS\6-GESTIÓN DE PROYECTOS\3-HERR EDT BIM\1-Mod. 1")
PDF_FILES = [
    PDF_DIR / "3-El cronograma del proyecto.pdf",
    PDF_DIR / "4-Capitulo 2 Unidad 2 Paso II El cronograma del proyecto.pdf",
    PDF_DIR / "5-Capitulo 2 Unidad 3 Paso III La curva de uso de recursos.pdf",
    PDF_DIR / "Caso de Estudio Proyecto Educativo en Haití.pdf",
    PDF_DIR / "Estructura Desglosada de Trabajo.pdf",
]


def load_e2e_env() -> None:
    if not VAULT_ENV.is_file():
        return
    for raw_line in VAULT_ENV.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def launch_browser(playwright):
    for channel in ("msedge", "chrome", None):
        try:
            kwargs: dict = {"headless": True}
            if channel:
                kwargs["channel"] = channel
            return playwright.chromium.launch(**kwargs)
        except Exception:
            continue
    return playwright.chromium.launch(headless=True)


def check_server(base_url: str) -> None:
    parsed = urlparse(base_url)
    host = parsed.hostname or "127.0.0.1"
    port = parsed.port or (443 if parsed.scheme == "https" else 80)
    try:
        with socket.create_connection((host, port), timeout=2):
            return
    except OSError as exc:
        raise RuntimeError(f"Servidor local no accesible en {base_url} ({exc}). Inicia 'npm run dev'.") from exc


def dismiss_cookie_banner(page) -> None:
    btn = page.get_by_role("button", name="Aceptar todas")
    if btn.count() > 0 and btn.first.is_visible():
        btn.first.click()
        page.wait_for_timeout(150)


def dismiss_modal_alert(page) -> None:
    ok_btn = page.get_by_role("button", name="Aceptar").or_(page.get_by_role("button", name="Entendido"))
    if ok_btn.count() > 0 and ok_btn.first.is_visible():
        ok_btn.first.click()
        page.wait_for_timeout(150)


def configure_lesson_content(
    page,
    lesson_index: int,
    video_url: str,
    transcript_text: str,
    pdfs: list[Path],
    task_title: str,
    quiz_question: str,
) -> None:
    # Expandir/editar leccion usando el boton Editar leccion
    edit_btns = page.locator('[data-tooltip="Editar lección"]')
    edit_btns.nth(lesson_index).click()
    page.locator('input[placeholder="https://www.youtube.com/embed/... o dejar vacío"]').fill(video_url)
    page.get_by_role("button", name="Guardar", exact=True).click()
    page.wait_for_timeout(400)

    # Subir transcripcion manual mediante el modal propio de Academy
    t_btn = page.locator("button", has_text="Subir transcripción").first
    if t_btn.count() > 0:
        t_btn.click()
        t_area = page.locator('textarea[placeholder*="Pega la transcripción"]')
        t_area.wait_for(state="visible", timeout=10000)
        t_area.fill(transcript_text)
        page.get_by_role("button", name="Guardar transcripción", exact=True).click()
        ok_btn = page.get_by_role("button", name="Aceptar").or_(page.get_by_role("button", name="Entendido"))
        ok_btn.first.wait_for(state="visible", timeout=15000)
        ok_btn.first.click()

    # Subir PDFs asignados a esta leccion
    for pdf_path in pdfs:
        if not pdf_path.is_file():
            raise FileNotFoundError(f"No existe el PDF: {pdf_path}")
        page.locator("button", has_text="+ Subir recurso").nth(lesson_index).click()
        title_input = page.locator('input[placeholder="Ej: Guía de ejercicios"]')
        title_input.wait_for(state="visible", timeout=10000)
        title_input.fill(pdf_path.stem)
        page.locator('input[type="file"]').set_input_files(str(pdf_path))
        page.get_by_role("button", name="Subir recurso", exact=True).click()
        title_input.wait_for(state="detached", timeout=30000)
        page.wait_for_load_state("networkidle", timeout=15000)

    # Crear Tarea / Entregable
    task_btns = page.locator("button", has_text="+ Crear Tarea")
    if task_btns.count() > 0:
        task_btns.first.click()
        page.locator('input[placeholder="Título de la tarea..."]').fill(task_title)
        page.locator('textarea[placeholder="Instrucciones para el estudiante (opcional)"]').fill(
            "Sube tu entregable en formato PDF."
        )
        page.get_by_role("button", name="Guardar tarea").click()
        page.wait_for_timeout(600)

    # Crear Quiz con pregunta de relleno (Loreal 1 / 2 / 3)
    quiz_btns = page.locator("button", has_text="+ Crear Quiz")
    if quiz_btns.count() > 0:
        quiz_btns.first.click()
        page.wait_for_timeout(600)
        add_q = page.locator("button", has_text="+ Agregar pregunta").last
        if add_q.count() > 0:
            add_q.click()
            page.locator('[placeholder="¿Cuál es la capital de Francia?"]').fill(quiz_question)
            page.locator('input[placeholder="Opción A"]').fill("Loreal 1")
            page.locator('input[placeholder="Opción B"]').fill("Loreal 2")
            page.locator('input[placeholder="Opción C"]').fill("Loreal 3")
            page.get_by_role("button", name="Agregar pregunta", exact=True).click()
            page.wait_for_timeout(600)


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
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on(
            "response",
            lambda r: http_errors.append(f"{r.status} {r.url}")
            if r.status >= 400 and "favicon" not in r.url
            else None,
        )

        try:
            current_step = "abrir-cursos-docente"
            page.goto(f"{BASE_URL}/academy/app/docente/cursos", wait_until="domcontentloaded", timeout=30000)
            page.wait_for_function(
                "() => window.location.pathname.includes('/login') || Boolean(document.querySelector('main h1, .academy-app-root h1'))",
                timeout=30000,
            )
            if "/login" in page.url:
                email = os.environ.get("ACADEMY_TEACHER_EMAIL", "")
                password = os.environ.get("ACADEMY_TEACHER_PASS", "")
                if not email or not password:
                    raise RuntimeError("Faltan credenciales ACADEMY_TEACHER_EMAIL / ACADEMY_TEACHER_PASS.")
                current_step = "login-docente"
                page.locator('input[type="email"], input[name="email"]').first.fill(email)
                page.locator('input[type="password"], input[name="password"]').first.fill(password)
                page.locator('button[type="submit"]').first.click()
                page.wait_for_function(
                    "() => !window.location.pathname.includes('/login') && Boolean(document.querySelector('main h1, .academy-app-root h1'))",
                    timeout=30000,
                )
                dismiss_cookie_banner(page)
                STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
                context.storage_state(path=str(STATE_PATH))
                if "/docente/cursos" not in page.url:
                    page.goto(f"{BASE_URL}/academy/app/docente/cursos", wait_until="networkidle", timeout=30000)

            current_step = "crear-curso-agentes-ia"
            page.goto(f"{BASE_URL}/academy/app/docente/cursos/nuevo", wait_until="networkidle", timeout=30000)
            dismiss_cookie_banner(page)
            page.wait_for_selector('input[name="title"]', timeout=20000)
            stamp = int(time.time())
            course_title = f"Agentes de IA ({stamp})"
            page.locator('input[name="title"]').fill(course_title)
            page.locator('textarea[name="description"]').fill(
                "Curso practico de Agentes de IA con videos, entregables PDF, transcripciones y quizzes."
            )
            cat_trigger = page.locator('[aria-label="Categoría del curso"]').first
            if cat_trigger.count() > 0:
                cat_trigger.click()
                first_option = page.locator('[role="option"], [role="listbox"] button').first
                if first_option.count() > 0:
                    first_option.click()
            page.locator('button[type="submit"]').click()
            page.wait_for_function("() => !window.location.pathname.endsWith('/cursos/nuevo')", timeout=30000)

            current_step = "abrir-gestion-curso"
            if "/docente/cursos" in page.url and page.url.rstrip("/").endswith("/docente/cursos"):
                page.locator("a", has_text=course_title).first.click()
                page.wait_for_load_state("networkidle", timeout=30000)

            current_step = "crear-modulo-y-lecciones"
            page.locator("button", has_text="Añadir módulo").click()
            page.locator('input[placeholder="Título del módulo..."]').fill("Módulo 1: Fundamentos de Agentes de IA")
            page.get_by_role("button", name="Crear módulo").click()
            page.wait_for_timeout(600)

            for l_title in ("Lección 1: Introducción a Agentes de IA", "Lección 2: Flujos y Herramientas"):
                page.locator("button", has_text="Añadir lección").first.click()
                page.locator('input[placeholder="Título de la lección..."]').fill(l_title)
                page.get_by_role("button", name="Crear", exact=True).click()
                page.wait_for_timeout(600)

            current_step = "configurar-leccion-1"
            configure_lesson_content(
                page,
                lesson_index=0,
                video_url="https://www.youtube.com/watch?v=UGh6q6rKVM4",
                transcript_text="Loreal 1 ipsum dolor sit amet, transcripción de prueba para lección 1 de Agentes de IA.",
                pdfs=PDF_FILES[:3],
                task_title="Entregable 1: Cronograma y Estructura de Agente",
                quiz_question="¿Pregunta de entrada Loreal 1?",
            )

            current_step = "configurar-leccion-2"
            configure_lesson_content(
                page,
                lesson_index=1,
                video_url="https://www.youtube.com/watch?v=Qb4J9P7n6zo",
                transcript_text="Loreal 2 ipsum dolor sit amet, transcripción de prueba para lección 2 de Agentes de IA.",
                pdfs=PDF_FILES[3:5],
                task_title="Entregable 2: Caso de Estudio y EDT",
                quiz_question="¿Pregunta de salida Loreal 2?",
            )

            if console_errors or page_errors or http_errors:
                raise RuntimeError("Se detectaron errores en consola/red durante la creación del curso.")

            print(f"E2E OK | Curso creado: {course_title} | URL final: {page.url}")
            return 0
        except Exception as exc:
            EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
            shot_path = EVIDENCE_DIR / f"fail-ai-course-{current_step}.png"
            try:
                page.screenshot(path=str(shot_path), full_page=True)
            except Exception:
                pass
            print("E2E FAIL")
            print(f"  paso: {current_step}")
            print(f"  url: {page.url}")
            print(f"  error: {exc}")
            print(f"  screenshot: {shot_path}")
            if console_errors:
                print(f"  console_errors: {console_errors[:3]}")
            if http_errors:
                print(f"  http_errors: {http_errors[:3]}")
            return 1
        finally:
            context.close()
            browser.close()


if __name__ == "__main__":
    sys.exit(main())
