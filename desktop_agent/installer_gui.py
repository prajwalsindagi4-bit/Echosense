"""EchoSense Desktop Agent — One-Click Windows Installer.

Extracts the bundled EchoSenseAgent application to %LOCALAPPDATA%\\EchoSense\\Agent,
registers Windows Startup auto-launch (HKCU\\...\\Run\\EchoSenseAgent),
and launches the background agent immediately.
Uses native Win32 MessageBoxW via ctypes (no tkinter DLL dependencies).
"""

from __future__ import annotations

import ctypes
import os
import shutil
import subprocess
import sys
import winreg
import zipfile
from pathlib import Path

STARTUP_REG_PATH = r"Software\Microsoft\Windows\CurrentVersion\Run"
STARTUP_VALUE_NAME = "EchoSenseAgent"

MB_OK = 0x00000000
MB_YESNO = 0x00000004
MB_ICONERROR = 0x00000010
MB_ICONQUESTION = 0x00000020
MB_ICONINFORMATION = 0x00000040
IDYES = 6


def msgbox(title: str, text: str, flags: int = MB_OK | MB_ICONINFORMATION) -> int:
    return ctypes.windll.user32.MessageBoxW(None, text, title, flags)


def get_bundled_zip() -> Path:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return Path(sys._MEIPASS) / "EchoSenseAgent.zip"
    return Path(__file__).resolve().parent / "dist" / "EchoSenseAgent.zip"


def stop_running_agent():
    """Stop any previously running EchoSenseAgent.exe before overwriting files."""
    try:
        subprocess.run(
            ["taskkill", "/F", "/IM", "EchoSenseAgent.exe"],
            capture_output=True,
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
    except Exception:
        pass


def install_agent() -> Path:
    zip_path = get_bundled_zip()
    if not zip_path.is_file():
        raise FileNotFoundError(f"Installer payload not found: {zip_path}")

    local_app_data = os.getenv("LOCALAPPDATA") or str(Path.home() / "AppData" / "Local")
    install_dir = Path(local_app_data) / "EchoSense" / "Agent"

    stop_running_agent()

    if install_dir.exists():
        shutil.rmtree(install_dir, ignore_errors=True)
    install_dir.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extractall(install_dir)

    exe_path = install_dir / "EchoSenseAgent.exe"
    if not exe_path.is_file():
        raise FileNotFoundError(f"Expected executable missing after extraction: {exe_path}")

    # Register auto-start with Windows
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, STARTUP_REG_PATH, 0, winreg.KEY_SET_VALUE) as key:
        winreg.SetValueEx(key, STARTUP_VALUE_NAME, 0, winreg.REG_SZ, f'"{exe_path}"')

    # Launch immediately in the background
    subprocess.Popen(
        [str(exe_path)],
        cwd=str(install_dir),
        creationflags=subprocess.DETACHED_PROCESS | subprocess.CREATE_NO_WINDOW,
        close_fds=True,
    )
    return exe_path


def main():
    try:
        choice = msgbox(
            "EchoSense Desktop Agent Setup",
            "Install EchoSense Desktop Agent?\n\n"
            "This will:\n"
            "• Install EchoSense Agent to your local AppData folder\n"
            "• Start it automatically when Windows starts\n"
            "• Run local microphone & volume control on 127.0.0.1:5055",
            MB_YESNO | MB_ICONQUESTION,
        )
        if choice != IDYES:
            return

        exe_path = install_agent()
        msgbox(
            "EchoSense Setup Complete",
            f"EchoSense Desktop Agent is installed and running!\n\n"
            f"Location: {exe_path}\n"
            f"Auto-start: Enabled\n\n"
            f"You can now return to the EchoSense website and click Start Monitoring.",
            MB_OK | MB_ICONINFORMATION,
        )
    except Exception as e:
        msgbox("EchoSense Setup Failed", f"Installation failed:\n{e}", MB_OK | MB_ICONERROR)
        sys.exit(1)


if __name__ == "__main__":
    main()
