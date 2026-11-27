"""EchoSense Local Desktop Agent HTTP Service (127.0.0.1 only).

Listens strictly on 127.0.0.1:5055 so only the local browser on the user's
Windows computer can query status, start/stop monitoring, or enroll 5 sound samples.
"""

from __future__ import annotations

import email.parser
import email.policy
import json
import logging
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from baseline_monitor import BaselineEchoSenseService

logger = logging.getLogger(__name__)

HOST = "127.0.0.1"
PORT = 5055

_ALLOWED_ORIGINS = {
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
}


class LocalAgentHandler(BaseHTTPRequestHandler):
    service: BaselineEchoSenseService  # injected on server class

    def log_message(self, format, *args):
        logger.debug("%s - %s", self.address_string(), format % args)

    def _is_loopback(self) -> bool:
        return self.client_address[0] in ("127.0.0.1", "::1")

    def _cors_origin(self) -> str | None:
        origin = self.headers.get("Origin", "")
        if origin in _ALLOWED_ORIGINS:
            return origin
        if origin.startswith("http://localhost:") or origin.startswith("http://127.0.0.1:"):
            return origin
        if origin.startswith("https://") and origin.endswith(".vercel.app"):
            return origin
        return None

    def _send_json(self, status_code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        origin = self._cors_origin()
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Access-Control-Allow-Private-Network", "true")
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        if not self._is_loopback():
            self.send_error(403, "Forbidden")
            return
        self._send_json(200, {"ok": True})

    def do_GET(self):
        if not self._is_loopback():
            self.send_error(403, "Forbidden")
            return

        path = urlparse(self.path).path
        if path == "/status":
            self._send_json(200, self.server.service.get_status())
            return

        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        if not self._is_loopback():
            self.send_error(403, "Forbidden")
            return

        path = urlparse(self.path).path

        if path == "/monitoring/start":
            try:
                status = self.server.service.start_monitoring()
                self._send_json(200, status)
            except Exception as e:
                logger.error(f"Failed to start monitoring: {e}")
                self._send_json(500, {"error": str(e)})
            return

        if path == "/monitoring/stop":
            try:
                status = self.server.service.stop_monitoring()
                self._send_json(200, status)
            except Exception as e:
                logger.error(f"Failed to stop monitoring: {e}")
                self._send_json(500, {"error": str(e)})
            return

        if path == "/enroll":
            self._handle_enroll()
            return

        self._send_json(404, {"error": "Not found"})

    def _handle_enroll(self):
        try:
            content_type = self.headers.get("Content-Type", "")
            content_length = int(self.headers.get("Content-Length", "0"))
            if "multipart/form-data" not in content_type or content_length <= 0:
                self._send_json(400, {"error": "Expected multipart/form-data with sound_name and 5 audio files."})
                return

            raw_body = self.rfile.read(content_length)
            raw_message = (
                f"Content-Type: {content_type}\r\nMIME-Version: 1.0\r\n\r\n".encode("utf-8")
                + raw_body
            )
            msg = email.parser.BytesParser(policy=email.policy.default).parsebytes(raw_message)

            sound_name = ""
            audio_parts: list[tuple[str, bytes]] = []

            for part in msg.iter_parts():
                name = part.get_param("name", header="content-disposition")
                filename = part.get_filename()
                payload = part.get_payload(decode=True) or b""
                if name == "sound_name":
                    sound_name = payload.decode("utf-8", errors="replace").strip()
                elif name == "audio":
                    audio_parts.append((filename or f"sample_{len(audio_parts) + 1}.webm", payload))

            if not sound_name:
                self._send_json(400, {"error": "sound_name is required."})
                return
            if len(audio_parts) != 5:
                self._send_json(400, {"error": f"Exactly 5 audio samples are required (got {len(audio_parts)})."})
                return

            with tempfile.TemporaryDirectory() as tmpdir:
                paths: list[Path] = []
                for idx, (fname, data) in enumerate(audio_parts):
                    ext = Path(fname).suffix or ".webm"
                    p = Path(tmpdir) / f"sample_{idx}{ext}"
                    p.write_bytes(data)
                    paths.append(p)

                result = self.server.service.enroll_5_samples(sound_name, paths)

            self._send_json(200, {"status": "ready", **result})
        except Exception as e:
            logger.error(f"Enrollment failed: {e}")
            self._send_json(500, {"error": str(e)})


class EchoSenseLocalHTTPServer(ThreadingHTTPServer):
    def __init__(self, service: BaselineEchoSenseService, host: str = HOST, port: int = PORT):
        self.service = service
        super().__init__((host, port), LocalAgentHandler)


def run_local_service(host: str = HOST, port: int = PORT):
    service = BaselineEchoSenseService()
    server = EchoSenseLocalHTTPServer(service, host=host, port=port)
    logger.info(f"EchoSense Desktop Agent listening on http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        service.stop_monitoring()
        server.server_close()
