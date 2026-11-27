"""EchoSense Desktop Agent — Backend API Client."""

import logging
import requests
from config import Config

logger = logging.getLogger(__name__)


class ApiClient:
    """Communicates with the EchoSense Flask backend."""

    def __init__(self, auth_manager):
        self.auth = auth_manager
        self.base_url = Config.API_URL

    def _headers(self) -> dict:
        h = {"Content-Type": "application/json"}
        h.update(self.auth.get_auth_headers())
        return h

    def _get(self, endpoint: str, params: dict | None = None):
        url = f"{self.base_url}{endpoint}"
        try:
            resp = requests.get(url, headers=self._headers(), params=params, timeout=10)
            resp.raise_for_status()
            return resp.json()
        except requests.RequestException as e:
            logger.error(f"GET {endpoint} failed: {e}")
            return None

    def _post(self, endpoint: str, data: dict | None = None):
        url = f"{self.base_url}{endpoint}"
        try:
            resp = requests.post(url, headers=self._headers(), json=data, timeout=10)
            resp.raise_for_status()
            return resp.json()
        except requests.RequestException as e:
            logger.error(f"POST {endpoint} failed: {e}")
            return None

    # --- Device Management ---

    def register_device(self, device_name: str, os_name: str, agent_version: str,
                        microphone: str | None = None) -> dict | None:
        """Register this desktop device with the backend."""
        return self._post("/devices/register", {
            "device_name": device_name,
            "operating_system": os_name,
            "agent_version": agent_version,
            "selected_microphone": microphone,
        })

    def send_heartbeat(self, device_id: str, status: str = "connected",
                       microphone: str | None = None) -> dict | None:
        """Send a heartbeat to keep the device connection alive."""
        data = {"device_id": device_id, "status": status}
        if microphone:
            data["selected_microphone"] = microphone
        return self._post("/devices/heartbeat", data)

    # --- Sound Profiles ---

    def get_sound_profiles(self) -> list:
        """Fetch all enabled sound profiles for this user."""
        result = self._get("/sounds")
        if result and "data" in result:
            data = result["data"]
            if isinstance(data, dict) and "data" in data:
                return data["data"]
            return data if isinstance(data, list) else []
        return []

    def download_sound_model(self, sound_id: str, dest_path: str) -> bool:
        """Download enrolled .npz profile from the backend to dest_path."""
        url = f"{self.base_url}/sounds/{sound_id}/model"
        try:
            resp = requests.get(url, headers=self.auth.get_auth_headers(), timeout=30)
            if resp.status_code == 200:
                import os
                os.makedirs(os.path.dirname(dest_path), exist_ok=True)
                with open(dest_path, "wb") as f:
                    f.write(resp.content)
                return True
        except requests.RequestException as e:
            logger.debug(f"Could not download model for {sound_id}: {e}")
        return False

    # --- Detection Actions ---

    def get_actions(self) -> list:
        """Fetch configured detection actions."""
        result = self._get("/actions")
        if result and "data" in result:
            return result["data"] if isinstance(result["data"], list) else []
        return []

    # --- Detection Events ---

    def report_detection(self, sound_profile_id: str, confidence: float,
                         action_performed: str, device_id: str | None = None) -> dict | None:
        """Report a sound detection event to the backend."""
        payload = {
            "sound_profile_id": sound_profile_id,
            "confidence": confidence,
            "action_performed": action_performed,
        }
        if device_id:
            payload["device_id"] = device_id

        result = self._post("/detections", payload)
        if result:
            logger.info(
                f"Detection reported: profile={sound_profile_id}, "
                f"confidence={confidence:.2f}, action={action_performed}"
            )
        return result
