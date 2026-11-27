"""EchoSense Desktop Agent — Main Agent Loop."""

import logging
import platform
import time
import threading

from config import Config
from auth import AuthManager
from api_client import ApiClient
from audio_capture import AudioCapture
from inference import InferenceEngine
from actions import ActionExecutor

logger = logging.getLogger(__name__)

AGENT_VERSION = "0.1.0"


class EchoSenseAgent:
    """Orchestrates authentication, audio capture, inference, and actions."""

    def __init__(self):
        self.auth = AuthManager()
        self.api = ApiClient(self.auth)
        self.capture = AudioCapture(
            sample_rate=Config.SAMPLE_RATE,
            chunk_duration=Config.CHUNK_DURATION,
        )
        self.inference = InferenceEngine()
        self.actions = ActionExecutor()

        self.device_id: str | None = None
        self.sound_profiles: list[dict] = []
        self.action_configs: list[dict] = []
        self._running = False
        self._heartbeat_thread: threading.Thread | None = None

    def start(self) -> bool:
        """Initialize and start the agent. Returns True on success."""
        # 1. Authenticate
        logger.info("Authenticating with EchoSense...")
        if not self.auth.sign_in():
            logger.error("Authentication failed. Check your credentials in .env")
            return False

        # 2. Register device
        logger.info("Registering device...")
        device_name = platform.node() or "Unknown-PC"
        os_name = f"{platform.system()} {platform.release()}"
        result = self.api.register_device(
            device_name=device_name,
            os_name=os_name,
            agent_version=AGENT_VERSION,
        )
        if result and "data" in result:
            self.device_id = result["data"].get("id")
            logger.info(f"Device registered: {self.device_id}")
        else:
            logger.warning("Device registration returned no data, continuing anyway.")

        # 3. Sync sound profiles and actions
        self._sync_profiles()

        # 4. Load ML model
        logger.info(f"Loading ML model from {Config.MODEL_PATH}...")
        model_loaded = self.inference.load_model(Config.MODEL_PATH)
        if not model_loaded:
            logger.warning(
                "ML model not loaded. The agent will run but won't detect sounds. "
                "Place your model files in the models/ directory."
            )

        # 5. Start audio capture
        logger.info("Starting audio capture...")
        try:
            self.capture.start()
        except RuntimeError as e:
            logger.error(f"Failed to start audio capture: {e}")
            return False

        # 6. Start heartbeat thread
        self._running = True
        self._heartbeat_thread = threading.Thread(
            target=self._heartbeat_loop, daemon=True
        )
        self._heartbeat_thread.start()

        logger.info("EchoSense Desktop Agent is running.")
        return True

    def stop(self):
        """Stop the agent gracefully."""
        self._running = False
        self.capture.stop()

        # Send disconnected heartbeat
        if self.device_id:
            self.api.send_heartbeat(self.device_id, status="disconnected")

        logger.info("Agent stopped.")

    def run_loop(self):
        """Main processing loop — runs until stopped."""
        profile_sync_interval = 300  # Re-sync profiles every 5 minutes
        last_sync = time.time()

        while self._running:
            # Periodically re-sync profiles
            if time.time() - last_sync > profile_sync_interval:
                self._sync_profiles()
                last_sync = time.time()

            # Get audio chunk
            audio = self.capture.get_chunk(timeout=2.0)
            if audio is None:
                continue

            # Skip if model not loaded
            if not self.inference.is_loaded:
                continue

            # Run inference against enrolled profiles
            matches = self.inference.predict_with_profiles(audio, self.sound_profiles)

            # Process matches above threshold
            for match in matches:
                if match["confidence"] < Config.DETECTION_THRESHOLD:
                    continue

                profile_id = match["profile_id"]
                sound_name = match["sound_name"]
                confidence = match["confidence"]

                logger.info(
                    f"DETECTED: {sound_name} "
                    f"(confidence={confidence:.2%}, profile={profile_id})"
                )

                # Find configured action for this profile
                action_type = "desktop_notification"
                target_volume = None
                for action in self.action_configs:
                    if (action.get("sound_profile_id") == profile_id and
                            action.get("is_enabled", True)):
                        action_type = action.get("action_type", "desktop_notification")
                        target_volume = action.get("target_volume")
                        break

                # Execute action
                action_result = self.actions.execute_action(
                    action_type, sound_name, confidence, target_volume
                )

                # Report detection to backend
                self.api.report_detection(
                    sound_profile_id=profile_id,
                    confidence=confidence,
                    action_performed=action_result,
                    device_id=self.device_id,
                )

    def _sync_profiles(self):
        """Sync sound profiles, enrolled .npz models, and action configs from the backend."""
        import os
        logger.info("Syncing sound profiles and actions...")
        self.sound_profiles = self.api.get_sound_profiles()
        self.action_configs = self.api.get_actions()

        downloaded = False
        for p in self.sound_profiles:
            if p.get("sound_type") == "personalized" and p.get("status") == "ready":
                dest = os.path.join(Config.MODEL_PATH, f"{p['id']}.npz")
                if not os.path.exists(dest):
                    if self.api.download_sound_model(p["id"], dest):
                        downloaded = True

        if downloaded and self.inference.is_loaded:
            self.inference.reload_custom_profiles(Config.MODEL_PATH)

        enabled = [p for p in self.sound_profiles if p.get("is_enabled")]
        logger.info(
            f"Synced {len(self.sound_profiles)} profiles "
            f"({len(enabled)} enabled), {len(self.action_configs)} actions."
        )

    def _heartbeat_loop(self):
        """Background thread that sends periodic heartbeats."""
        while self._running:
            if self.device_id:
                mic_name = None
                devices = self.capture.list_devices()
                if devices:
                    mic_name = devices[0]["name"]  # Report first available mic
                self.api.send_heartbeat(
                    self.device_id,
                    status="monitoring" if self.capture.is_running else "connected",
                    microphone=mic_name,
                )
            time.sleep(Config.HEARTBEAT_INTERVAL)
