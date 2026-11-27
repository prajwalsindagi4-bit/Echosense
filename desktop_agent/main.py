"""EchoSense Desktop Agent — Entry Point.

Runs the local-only HTTP service (127.0.0.1:5055) with optional Windows tray icon
and automatic startup registration. No .env, Conda, or PowerShell commands required
after installation.
"""

from __future__ import annotations

import argparse
import logging
import os
import sys
from pathlib import Path

from local_service import HOST, PORT, EchoSenseLocalHTTPServer
from baseline_monitor import BaselineEchoSenseService

STARTUP_REG_PATH = r"Software\Microsoft\Windows\CurrentVersion\Run"
STARTUP_VALUE_NAME = "EchoSenseAgent"


def setup_logging():
    log_dir = Path(os.getenv("LOCALAPPDATA") or Path.home()) / "EchoSense"
    log_dir.mkdir(parents=True, exist_ok=True)
    log_file = log_dir / "agent.log"

    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
        handlers=[
            logging.FileHandler(log_file, encoding="utf-8"),
            logging.StreamHandler(sys.stdout) if sys.stdout else logging.NullHandler(),
        ],
    )


def register_windows_autostart(executable_path: str | None = None):
    """Add EchoSenseAgent to HKCU Run so it starts automatically when Windows boots."""
    import winreg

    target = executable_path or sys.executable
    if not getattr(sys, "frozen", False):
        target = f'"{sys.executable}" "{Path(__file__).resolve()}"'
    else:
        target = f'"{target}"'

    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, STARTUP_REG_PATH, 0, winreg.KEY_SET_VALUE) as key:
        winreg.SetValueEx(key, STARTUP_VALUE_NAME, 0, winreg.REG_SZ, target)


def main():
    parser = argparse.ArgumentParser(description="EchoSense Desktop Agent")
    parser.add_argument("--register-autostart", action="store_true", help="Register Windows auto-start and exit")
    args = parser.parse_args()

    if args.register_autostart:
        register_windows_autostart()
        return

    setup_logging()
    logger = logging.getLogger("echosense.agent")
    logger.info(f"Starting EchoSense Desktop Agent on http://{HOST}:{PORT}")

    service = BaselineEchoSenseService()
    server = EchoSenseLocalHTTPServer(service, host=HOST, port=PORT)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        service.stop_monitoring()
        server.server_close()


if __name__ == "__main__":
    main()
