"""EchoSense Desktop Agent — Windows Actions (volume control, notifications)."""

import logging
import platform

logger = logging.getLogger(__name__)

# Windows volume control via pycaw
_pycaw_available = False
if platform.system() == "Windows":
    try:
        from ctypes import cast, POINTER
        from comtypes import CLSCTX_ALL
        from pycaw.pycaw import AudioUtilities, IAudioEndpointVolume
        _pycaw_available = True
    except ImportError:
        logger.warning("pycaw not installed. Volume control disabled.")

# Desktop notifications via plyer
_plyer_available = False
try:
    from plyer import notification as plyer_notification
    _plyer_available = True
except ImportError:
    logger.warning("plyer not installed. Desktop notifications disabled.")


class ActionExecutor:
    """Executes detection response actions on Windows."""

    def __init__(self):
        self._volume_interface = None
        self._original_volume: float | None = None
        self._setup_volume()

    def _setup_volume(self):
        """Initialize Windows audio endpoint for volume control."""
        if not _pycaw_available:
            return
        try:
            devices = AudioUtilities.GetSpeakers()
            interface = devices.Activate(
                IAudioEndpointVolume._iid_, CLSCTX_ALL, None
            )
            self._volume_interface = cast(interface, POINTER(IAudioEndpointVolume))
            logger.info("Windows volume control initialized.")
        except Exception as e:
            logger.error(f"Failed to initialize volume control: {e}")

    def get_volume(self) -> float:
        """Get current system volume (0.0 to 1.0)."""
        if self._volume_interface:
            try:
                return self._volume_interface.GetMasterVolumeLevelScalar()
            except Exception:
                pass
        return 0.5

    def set_volume(self, level: float):
        """Set system volume (0.0 to 1.0)."""
        if self._volume_interface:
            try:
                level = max(0.0, min(1.0, level))
                self._volume_interface.SetMasterVolumeLevelScalar(level, None)
                logger.info(f"Volume set to {level * 100:.0f}%")
            except Exception as e:
                logger.error(f"Failed to set volume: {e}")

    def reduce_volume(self, target_percent: int = 20):
        """Reduce volume to target percentage, saving original level."""
        self._original_volume = self.get_volume()
        target = target_percent / 100.0
        if self.get_volume() > target:
            self.set_volume(target)
            return f"Volume reduced to {target_percent}%"
        return f"Volume already at or below {target_percent}%"

    def restore_volume(self):
        """Restore volume to the level before reduction."""
        if self._original_volume is not None:
            self.set_volume(self._original_volume)
            msg = f"Volume restored to {self._original_volume * 100:.0f}%"
            self._original_volume = None
            return msg
        return "No saved volume to restore"

    def show_notification(self, title: str, message: str, timeout: int = 5):
        """Show a Windows desktop notification."""
        if _plyer_available:
            try:
                plyer_notification.notify(
                    title=title,
                    message=message,
                    app_name="EchoSense",
                    timeout=timeout,
                )
                logger.info(f"Notification: {title} — {message}")
                return
            except Exception as e:
                logger.warning(f"plyer notification failed: {e}")

        # Fallback: just log it
        logger.info(f"[NOTIFICATION] {title}: {message}")

    def execute_action(self, action_type: str, sound_name: str,
                       confidence: float, target_volume: int | None = None) -> str:
        """Execute a detection action and return a description of what was done."""
        if action_type == "reduce_volume":
            tv = target_volume if target_volume is not None else 20
            result = self.reduce_volume(tv)
            self.show_notification(
                "EchoSense Detection",
                f"Detected: {sound_name} ({confidence:.0%}). {result}"
            )
            return result

        elif action_type == "pause_audio":
            # Media pause requires platform-specific key simulation
            try:
                import ctypes
                VK_MEDIA_PLAY_PAUSE = 0xB3
                KEYEVENTF_EXTENDEDKEY = 0x0001
                KEYEVENTF_KEYUP = 0x0002
                ctypes.windll.user32.keybd_event(
                    VK_MEDIA_PLAY_PAUSE, 0, KEYEVENTF_EXTENDEDKEY, 0
                )
                ctypes.windll.user32.keybd_event(
                    VK_MEDIA_PLAY_PAUSE, 0, KEYEVENTF_EXTENDEDKEY | KEYEVENTF_KEYUP, 0
                )
                result = "Media playback toggled"
            except Exception as e:
                result = f"Media pause failed: {e}"
            self.show_notification(
                "EchoSense Detection",
                f"Detected: {sound_name} ({confidence:.0%}). {result}"
            )
            return result

        elif action_type == "desktop_notification":
            self.show_notification(
                "EchoSense Detection",
                f"Detected: {sound_name} (confidence: {confidence:.0%})"
            )
            return "Desktop notification shown"

        elif action_type == "play_alert":
            try:
                import winsound
                winsound.MessageBeep(winsound.MB_ICONEXCLAMATION)
                result = "Alert sound played"
            except Exception:
                result = "Alert sound unavailable"
            self.show_notification(
                "EchoSense Detection",
                f"Detected: {sound_name} ({confidence:.0%})"
            )
            return result

        else:
            self.show_notification(
                "EchoSense Detection",
                f"Detected: {sound_name} ({confidence:.0%})"
            )
            return f"Unknown action type: {action_type}"
