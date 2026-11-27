"""Build EchoSenseAgent.exe and EchoSenseSetup.exe using PyInstaller."""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO_ROOT = ROOT.parent
DIST_DIR = ROOT / "dist"
BUILD_DIR = ROOT / "build"
BG_FEATURES_SRC = Path.home() / "custom_sound_profiles" / "background_features.npy"
DOWNLOADS_DIR = REPO_ROOT / "frontend" / "public" / "downloads"


def run(cmd: list[str]):
    print(">>", " ".join(cmd))
    subprocess.run(cmd, cwd=str(ROOT), check=True)


def main():
    if not BG_FEATURES_SRC.is_file():
        raise FileNotFoundError(f"Missing baseline background features: {BG_FEATURES_SRC}")

    # Copy background_features.npy into desktop_agent/custom_sound_profiles for bundling
    local_profiles = ROOT / "custom_sound_profiles"
    local_profiles.mkdir(parents=True, exist_ok=True)
    shutil.copy2(BG_FEATURES_SRC, local_profiles / "background_features.npy")

    # 1. Build EchoSenseAgent.exe (--onedir --noconsole)
    agent_cmd = [
        sys.executable,
        "-m",
        "PyInstaller",
        "--noconfirm",
        "--clean",
        "--onedir",
        "--noconsole",
        "--name",
        "EchoSenseAgent",
        "--add-data",
        f"{local_profiles};custom_sound_profiles",
        "--collect-all",
        "tensorflow_hub",
        "--collect-all",
        "imageio_ffmpeg",
        "--collect-all",
        "sounddevice",
        "--hidden-import",
        "pycaw",
        "--hidden-import",
        "comtypes",
        "--hidden-import",
        "sklearn.pipeline",
        "--hidden-import",
        "sklearn.preprocessing",
        "--hidden-import",
        "sklearn.svm",
        "main.py",
    ]
    run(agent_cmd)

    # 2. Zip EchoSenseAgent directory into dist/EchoSenseAgent.zip
    agent_dir = DIST_DIR / "EchoSenseAgent"
    zip_path = DIST_DIR / "EchoSenseAgent.zip"
    if zip_path.exists():
        zip_path.unlink()

    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for file_path in agent_dir.rglob("*"):
            if file_path.is_file():
                zf.write(file_path, file_path.relative_to(agent_dir))
    print(f"Created {zip_path} ({zip_path.stat().st_size // (1024 * 1024)} MB)")

    # 3. Build single-file EchoSenseSetup.exe (--onefile --noconsole)
    setup_cmd = [
        sys.executable,
        "-m",
        "PyInstaller",
        "--noconfirm",
        "--clean",
        "--onefile",
        "--noconsole",
        "--name",
        "EchoSenseSetup",
        "--add-data",
        f"{zip_path};.",
        "installer_gui.py",
    ]
    run(setup_cmd)

    # 4. Copy EchoSenseSetup.exe to frontend/public/downloads/
    DOWNLOADS_DIR.mkdir(parents=True, exist_ok=True)
    setup_exe = DIST_DIR / "EchoSenseSetup.exe"
    shutil.copy2(setup_exe, DOWNLOADS_DIR / "EchoSenseSetup.exe")
    print(f"Copied installer to {DOWNLOADS_DIR / 'EchoSenseSetup.exe'}")


if __name__ == "__main__":
    main()
