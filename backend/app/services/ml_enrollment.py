"""Background ML enrollment service for EchoSense backend."""

from __future__ import annotations

import logging
import os
import shutil
import subprocess
import sys
import threading
from pathlib import Path

from app.services.supabase_client import get_supabase

logger = logging.getLogger(__name__)

_REPO_ROOT = Path(__file__).resolve().parents[3]
_ENROLL_CLI = _REPO_ROOT / "Model" / "enroll_cli.py"
_PROFILES_DIR = _REPO_ROOT / "Model" / "profiles"


def _find_ml_python() -> str | None:
    """Return a Python executable that has tensorflow & tensorflow_hub installed."""
    candidates = [
        os.getenv("ML_PYTHON_EXECUTABLE", ""),
        sys.executable,
        r"C:\Users\prajw\anaconda3\envs\majorproject\python.exe",
        shutil.which("python") or "",
    ]
    for exe in candidates:
        if not exe or not os.path.exists(exe):
            continue
        try:
            res = subprocess.run(
                [exe, "-c", "import tensorflow, tensorflow_hub, imageio_ffmpeg, soundfile"],
                capture_output=True,
                timeout=15,
            )
            if res.returncode == 0:
                return exe
        except Exception:
            continue
    return None


def get_profile_npz_path(user_id: str, sound_id: str) -> Path:
    """Return path where a user's enrolled .npz profile is stored."""
    return _PROFILES_DIR / user_id / f"{sound_id}.npz"


def _collect_sample_files(user_id: str, sound_id: str) -> list[Path]:
    """Gather local audio files for the sound profile, downloading from Supabase Storage if needed."""
    upload_dir = Path(os.getenv("UPLOAD_FOLDER", "uploads")) / user_id / sound_id
    files: list[Path] = []
    if upload_dir.exists():
        files = [p for p in upload_dir.iterdir() if p.is_file()]

    if files:
        return files

    # Fallback: download from Supabase Storage using sound_samples rows
    try:
        supabase = get_supabase()
        rows = (
            supabase.table("sound_samples")
            .select("storage_path")
            .eq("sound_profile_id", sound_id)
            .eq("user_id", user_id)
            .execute()
        )
        if rows.data:
            upload_dir.mkdir(parents=True, exist_ok=True)
            for row in rows.data:
                sp = row.get("storage_path")
                if not sp:
                    continue
                data = supabase.storage.from_("sound-samples").download(sp)
                local_file = upload_dir / Path(sp).name
                local_file.write_bytes(data)
                files.append(local_file)
    except Exception as e:
        logger.warning(f"Could not download samples from Supabase Storage: {e}")

    return files


def _run_enrollment_job(user_id: str, sound_id: str, sound_name: str):
    """Execute YAMNet feature extraction in background and update sound_profiles.status."""
    supabase = get_supabase()

    ml_python = _find_ml_python()
    if not ml_python or not _ENROLL_CLI.exists():
        logger.warning("ML Python environment not found; leaving sound in awaiting_processing.")
        supabase.table("sound_profiles").update({"status": "awaiting_processing"}).eq(
            "id", sound_id
        ).eq("user_id", user_id).execute()
        return

    sample_files = _collect_sample_files(user_id, sound_id)
    if not sample_files:
        logger.warning(f"No sample files found for sound {sound_id}")
        supabase.table("sound_profiles").update({"status": "processing_failed"}).eq(
            "id", sound_id
        ).eq("user_id", user_id).execute()
        return

    out_path = get_profile_npz_path(user_id, sound_id)
    cmd = [
        ml_python,
        str(_ENROLL_CLI),
        "--sound-name",
        sound_name,
        "--output",
        str(out_path),
        *[str(f) for f in sample_files],
    ]

    try:
        logger.info(f"Running ML enrollment for sound {sound_id} ({len(sample_files)} samples)...")
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
        if res.returncode == 0 and out_path.exists():
            supabase.table("sound_profiles").update({"status": "ready"}).eq(
                "id", sound_id
            ).eq("user_id", user_id).execute()
            logger.info(f"Enrollment complete for sound {sound_id} -> {out_path}")
        else:
            logger.error(f"Enrollment failed (code {res.returncode}): {res.stderr[-800:]}")
            supabase.table("sound_profiles").update({"status": "processing_failed"}).eq(
                "id", sound_id
            ).eq("user_id", user_id).execute()
    except Exception as e:
        logger.error(f"Enrollment exception for {sound_id}: {e}")
        supabase.table("sound_profiles").update({"status": "processing_failed"}).eq(
            "id", sound_id
        ).eq("user_id", user_id).execute()


def enqueue_enrollment(user_id: str, sound_id: str, sound_name: str) -> str:
    """Mark sound as processing and launch background enrollment thread."""
    supabase = get_supabase()
    supabase.table("sound_profiles").update({"status": "processing"}).eq(
        "id", sound_id
    ).eq("user_id", user_id).execute()

    thread = threading.Thread(
        target=_run_enrollment_job,
        args=(user_id, sound_id, sound_name),
        daemon=True,
    )
    thread.start()
    return "processing"
