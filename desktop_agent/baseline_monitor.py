"""EchoSense Baseline Monitor & Custom Sound Trainer.

Preserves the exact detection, feature-extraction, SVM training, and Windows
master-volume control behavior from Model/EchoMlModel.ipynb (Cells 97-98, 104-105).
"""

from __future__ import annotations

import logging
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from datetime import datetime
from math import gcd
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sounddevice as sd
import soundfile as sf
import imageio_ffmpeg
from scipy.signal import resample_poly
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

logger = logging.getLogger(__name__)

# ==================================================
# BASELINE CONFIGURATION (Matches EchoMlModel.ipynb)
# ==================================================
YAMNET_URL = "https://tfhub.dev/google/yamnet/1"

DETECTION_CONFIRMATION = 2
CUSTOM_CONFIRMATION = 2
CUSTOM_DECISION_THRESHOLD = 0.20
CUSTOM_RECORDING_SECONDS = 4

TARGET_VOLUME = 0.10
RELEASE_DELAY = 10.0

WINDOW_SECONDS = 1.0
RECORDING_RATE = 48000
CHECK_INTERVAL = 0.5
THRESHOLD = 0.10


def get_default_profile_dir() -> Path:
    """Return user-writable profile directory in %LOCALAPPDATA%\\EchoSense\\custom_sound_profiles."""
    local_app_data = os.getenv("LOCALAPPDATA") or str(Path.home() / "AppData" / "Local")
    profile_dir = Path(local_app_data) / "EchoSense" / "custom_sound_profiles"
    profile_dir.mkdir(parents=True, exist_ok=True)
    return profile_dir


def ensure_background_features(profile_dir: Path) -> Path:
    """Ensure background_features.npy exists in profile_dir (copying from bundled or baseline path)."""
    dest = profile_dir / "background_features.npy"
    if dest.exists():
        return dest

    candidates: list[Path] = []
    meipass = getattr(sys, "_MEIPASS", None)
    if getattr(sys, "frozen", False) and meipass:
        candidates.append(Path(meipass) / "custom_sound_profiles" / "background_features.npy")
    candidates.extend([
        Path(__file__).resolve().parent / "custom_sound_profiles" / "background_features.npy",
        Path.home() / "custom_sound_profiles" / "background_features.npy",
    ])

    for src in candidates:
        if src.is_file():
            shutil.copy2(src, dest)
            logger.info(f"Copied background_features.npy from {src} to {dest}")
            return dest

    raise FileNotFoundError(
        f"background_features.npy not found in {profile_dir} or bundled paths."
    )


# ==================================================
# WINDOWS VOLUME CONTROL (pycaw)
# ==================================================
def _get_default_volume_control():
    import comtypes
    from pycaw.pycaw import AudioUtilities

    comtypes.CoInitialize()
    device = AudioUtilities.GetSpeakers()
    return device.EndpointVolume


def get_default_volume() -> float:
    return float(_get_default_volume_control().GetMasterVolumeLevelScalar())


def set_default_volume(volume: float) -> None:
    volume = max(0.0, min(1.0, float(volume)))
    _get_default_volume_control().SetMasterVolumeLevelScalar(volume, None)


# ==================================================
# AUDIO RESAMPLING & DECODING
# ==================================================
def fast_resample(audio: np.ndarray, original_rate: int = 48000, target_rate: int = 16000) -> np.ndarray:
    audio = np.asarray(audio, dtype=np.float32).flatten()
    if original_rate == target_rate:
        return audio
    if original_rate % target_rate == 0:
        divisor = original_rate // target_rate
        return resample_poly(audio, up=1, down=divisor).astype(np.float32)
    common = gcd(original_rate, target_rate)
    return resample_poly(
        audio,
        up=target_rate // common,
        down=original_rate // common,
    ).astype(np.float32)


def decode_audio_to_16k(file_path: str | Path) -> np.ndarray:
    """Decode browser .webm / .wav / .m4a audio file to 16 kHz mono float32."""
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as temp:
        output_path = Path(temp.name)

    try:
        subprocess.run(
            [
                ffmpeg_exe,
                "-y",
                "-i",
                str(file_path),
                "-vn",
                "-ac",
                "1",
                "-ar",
                "16000",
                str(output_path),
            ],
            capture_output=True,
            check=True,
        )
        audio, _ = sf.read(output_path, dtype="float32")
        return np.asarray(audio, dtype=np.float32).flatten()
    finally:
        output_path.unlink(missing_ok=True)


# ==================================================
# BASELINE ENGINE (YAMNet + SVM + Continuous Monitor)
# ==================================================
class BaselineEchoSenseService:
    """Manages YAMNet, custom SVM enrollment/training, and continuous mic monitoring."""

    def __init__(self, profile_dir: Path | None = None):
        self.profile_dir = profile_dir or get_default_profile_dir()
        self.profile_dir.mkdir(parents=True, exist_ok=True)

        self._tf = None
        self._yamnet = None
        self._class_map: pd.DataFrame | None = None
        self._model_lock = threading.Lock()

        self._custom_classifiers: dict[str, Pipeline] = {}
        self._classifier_lock = threading.Lock()

        self._monitor_thread: threading.Thread | None = None
        self._stop_event = threading.Event()
        self._monitoring = False
        self._volume_reduced = False
        self._original_volume: float | None = None
        self._last_detection: str | None = None
        self._mic_name: str = ""
        self._last_error: str | None = None

        ensure_background_features(self.profile_dir)
        self._load_existing_classifiers()

    def _ensure_yamnet_loaded(self):
        with self._model_lock:
            if self._yamnet is not None:
                return
            import tensorflow as tf
            import tensorflow_hub as hub

            logger.info("Loading YAMNet model...")
            self._tf = tf
            self._yamnet = hub.load(YAMNET_URL)
            class_map_path = self._yamnet.class_map_path().numpy().decode("utf-8")
            self._class_map = pd.read_csv(class_map_path)
            logger.info(f"YAMNet loaded ({len(self._class_map)} classes).")

    def _load_existing_classifiers(self):
        classifier_path = self.profile_dir / "all_custom_classifiers.pkl"
        if classifier_path.is_file():
            try:
                loaded = joblib.load(classifier_path)
                if isinstance(loaded, dict):
                    with self._classifier_lock:
                        self._custom_classifiers = loaded
                    logger.info(f"Loaded custom classifiers: {list(loaded.keys())}")
            except Exception as e:
                logger.warning(f"Failed to load existing classifiers: {e}")

    def detect_baby_cry(self, audio_16k: np.ndarray, threshold: float = THRESHOLD) -> dict:
        self._ensure_yamnet_loaded()
        assert self._yamnet is not None and self._tf is not None and self._class_map is not None
        audio_arr = np.asarray(audio_16k, dtype=np.float32).flatten()
        with self._model_lock:
            scores, _, _ = self._yamnet(self._tf.convert_to_tensor(audio_arr, dtype=self._tf.float32))
            mean_scores = self._tf.reduce_mean(scores, axis=0).numpy()

        crying_idx = self._class_map.index[
            self._class_map["display_name"] == "Baby cry, infant cry"
        ]
        crying_score = float(mean_scores[crying_idx[0]]) if len(crying_idx) > 0 else 0.0
        return {
            "sound": "Baby cry, infant cry",
            "score": round(crying_score, 4),
            "detected": crying_score >= threshold,
        }

    def extract_custom_sound_features(self, audio_16k: np.ndarray) -> np.ndarray:
        self._ensure_yamnet_loaded()
        assert self._yamnet is not None and self._tf is not None
        audio_arr = np.asarray(audio_16k, dtype=np.float32).flatten()
        if len(audio_arr) == 0:
            raise ValueError("Audio is empty.")
        if len(audio_arr) < 16000:
            audio_arr = np.pad(audio_arr, (0, 16000 - len(audio_arr)), mode="constant")

        with self._model_lock:
            _, embeddings, _ = self._yamnet(
                self._tf.convert_to_tensor(audio_arr, dtype=self._tf.float32)
            )
            emb_np = embeddings.numpy()

        mean_f = np.mean(emb_np, axis=0)
        std_f = np.std(emb_np, axis=0)
        max_f = np.max(emb_np, axis=0)
        features = np.concatenate([mean_f, std_f, max_f]).astype(np.float32)
        if features.shape[0] != 3072:
            raise ValueError(f"Expected 3072 features, got {features.shape[0]}")
        return features

    def train_all_custom_classifiers(self) -> dict[str, Pipeline]:
        """Train StandardScaler + RBF SVC for every .npz profile in profile_dir."""
        bg_path = ensure_background_features(self.profile_dir)
        background = np.load(bg_path)

        classifiers: dict[str, Pipeline] = {}
        for profile_file in self.profile_dir.glob("*.npz"):
            data = np.load(profile_file, allow_pickle=True)
            sound_name = str(data["sound_name"])
            positive = np.asarray(data["examples"], dtype=np.float32)
            if len(positive) < 2:
                continue

            X = np.vstack([background, positive])
            y = np.concatenate([
                np.zeros(len(background), dtype=int),
                np.ones(len(positive), dtype=int),
            ])
            model = Pipeline([
                ("scaler", StandardScaler()),
                ("svm", SVC(kernel="rbf", C=1.0, gamma="scale", class_weight="balanced")),
            ])
            model.fit(X, y)
            classifiers[sound_name] = model
            logger.info(f"Trained SVM classifier for '{sound_name}' ({len(positive)} positive samples)")

        if classifiers:
            joblib.dump(classifiers, self.profile_dir / "all_custom_classifiers.pkl")

        with self._classifier_lock:
            self._custom_classifiers = classifiers

        return classifiers

    def enroll_5_samples(self, sound_name: str, audio_paths: list[Path]) -> dict:
        """Enroll 5 recorded audio files by repeating each 4 times (20 training inputs) and retraining SVM."""
        clean_name = sound_name.strip()
        if not clean_name:
            raise ValueError("Sound name cannot be empty.")
        if len(audio_paths) != 5:
            raise ValueError(f"Exactly 5 audio recordings are required, got {len(audio_paths)}.")

        self._ensure_yamnet_loaded()

        base_features: list[np.ndarray] = []
        for path in audio_paths:
            audio_16k = decode_audio_to_16k(path)
            feat = self.extract_custom_sound_features(audio_16k)
            base_features.append(feat)

        # Repeat each of the 5 recordings 4 times -> 20 training inputs
        repeated_features: list[np.ndarray] = []
        for feat in base_features:
            for _ in range(4):
                repeated_features.append(feat.copy())

        examples = np.stack(repeated_features).astype(np.float32)
        if examples.shape != (20, 3072):
            raise ValueError(f"Expected (20, 3072) training inputs, got {examples.shape}")

        safe_name = "".join(c if c.isalnum() or c in "_-" else "_" for c in clean_name)
        save_path = self.profile_dir / f"{safe_name}.npz"
        np.savez(
            save_path,
            sound_name=clean_name,
            profile=np.mean(examples, axis=0),
            examples=examples,
            created_at=datetime.now().isoformat(),
        )

        updated = self.train_all_custom_classifiers()
        return {
            "sound_name": clean_name,
            "training_inputs": int(examples.shape[0]),
            "profile_path": str(save_path),
            "available_sounds": list(updated.keys()),
        }

    def get_status(self) -> dict:
        with self._classifier_lock:
            custom_sounds = list(self._custom_classifiers.keys())
        return {
            "agent_available": True,
            "monitoring": self._monitoring,
            "mic_name": self._mic_name,
            "custom_sounds": custom_sounds,
            "volume_reduced": self._volume_reduced,
            "last_detection": self._last_detection,
            "last_error": self._last_error,
        }

    def start_monitoring(self) -> dict:
        if self._monitoring:
            return self.get_status()

        self._last_error = None
        self._ensure_yamnet_loaded()
        self._load_existing_classifiers()

        mic_device = sd.default.device[0]
        if mic_device is None or mic_device < 0:
            raise RuntimeError("No default microphone device available.")
        mic_info = sd.query_devices(mic_device, "input")
        if mic_info["max_input_channels"] < 1:
            raise RuntimeError("Selected microphone has no input channels.")
        self._mic_name = str(mic_info["name"])

        self._stop_event.clear()
        self._monitoring = True
        self._monitor_thread = threading.Thread(
            target=self._monitor_loop,
            args=(mic_device,),
            daemon=True,
        )
        self._monitor_thread.start()
        logger.info("Continuous monitoring started.")
        return self.get_status()

    def stop_monitoring(self) -> dict:
        if not self._monitoring:
            return self.get_status()

        self._stop_event.set()
        if self._monitor_thread and self._monitor_thread.is_alive():
            self._monitor_thread.join(timeout=5.0)
        self._monitoring = False
        self._restore_original_volume()
        logger.info("Continuous monitoring stopped.")
        return self.get_status()

    def _trigger_volume_reduction(self, reason: str):
        try:
            current_volume = get_default_volume()
            if current_volume > TARGET_VOLUME + 0.01:
                if not self._volume_reduced:
                    self._original_volume = current_volume
                set_default_volume(TARGET_VOLUME)
                time.sleep(0.1)
                self._volume_reduced = True
                self._last_detection = f"{reason} ({datetime.now().strftime('%H:%M:%S')})"
                logger.info(
                    f"ALERT [{reason}]: Windows volume reduced from "
                    f"{round(current_volume * 100, 1)}% to {round(get_default_volume() * 100, 1)}%"
                )
        except Exception as e:
            logger.error(f"Volume reduction error: {e}")

    def _restore_original_volume(self):
        if self._volume_reduced and self._original_volume is not None:
            try:
                set_default_volume(self._original_volume)
                logger.info(
                    f"Windows volume restored to {round(self._original_volume * 100, 1)}%"
                )
            except Exception as e:
                logger.error(f"Volume restore error: {e}")
            finally:
                self._volume_reduced = False

    def _monitor_loop(self, mic_device: int):
        """Exact baseline continuous monitoring loop from EchoMlModel.ipynb Cell 105."""
        import comtypes

        comtypes.CoInitialize()
        cry_count = 0
        custom_counts: dict[str, int] = {}
        last_sound_time = 0.0
        self._volume_reduced = False
        self._original_volume = get_default_volume()

        audio_buffer = np.zeros(int(WINDOW_SECONDS * RECORDING_RATE), dtype=np.float32)
        custom_audio_buffer = np.zeros(
            int(CUSTOM_RECORDING_SECONDS * RECORDING_RATE), dtype=np.float32
        )
        custom_samples_collected = 0
        chunk_frames = int(CHECK_INTERVAL * RECORDING_RATE)

        try:
            with sd.InputStream(
                samplerate=RECORDING_RATE,
                channels=1,
                dtype="float32",
                device=mic_device,
                blocksize=chunk_frames,
            ) as stream:
                while not self._stop_event.is_set():
                    data, _ = stream.read(chunk_frames)
                    new_audio = np.asarray(data, dtype=np.float32).flatten()

                    # Update buffers
                    audio_buffer = np.concatenate((audio_buffer, new_audio))[-len(audio_buffer):]
                    custom_audio_buffer = np.concatenate((custom_audio_buffer, new_audio))[
                        -len(custom_audio_buffer):
                    ]
                    custom_samples_collected = min(
                        len(custom_audio_buffer),
                        custom_samples_collected + len(new_audio),
                    )

                    # Baby cry detection (YAMNet)
                    audio_16k = fast_resample(audio_buffer)
                    cry_result = self.detect_baby_cry(audio_16k, threshold=THRESHOLD)
                    baby_detected = bool(cry_result["detected"])
                    cry_count = cry_count + 1 if baby_detected else 0
                    baby_confirmed = cry_count >= DETECTION_CONFIRMATION

                    # Custom sound detection (SVM)
                    detected_custom_sounds: list[str] = []
                    if custom_samples_collected >= len(custom_audio_buffer):
                        with self._classifier_lock:
                            classifiers_snapshot = dict(self._custom_classifiers)

                        if classifiers_snapshot:
                            custom_audio_16k = fast_resample(custom_audio_buffer)
                            custom_features = self.extract_custom_sound_features(
                                custom_audio_16k
                            ).reshape(1, -1)

                            for sound_name, classifier in classifiers_snapshot.items():
                                if sound_name not in custom_counts:
                                    custom_counts[sound_name] = 0
                                pred = classifier.predict(custom_features)[0]
                                decision_score = float(classifier.decision_function(custom_features)[0])
                                sound_detected = (
                                    pred == 1 and decision_score >= CUSTOM_DECISION_THRESHOLD
                                )
                                custom_counts[sound_name] = (
                                    custom_counts[sound_name] + 1 if sound_detected else 0
                                )
                                if custom_counts[sound_name] >= CUSTOM_CONFIRMATION:
                                    detected_custom_sounds.append(sound_name)

                    # Combined volume reduction
                    active_sources: list[str] = []
                    if baby_confirmed:
                        active_sources.append("BABY CRY")
                    active_sources.extend(detected_custom_sounds)

                    if active_sources:
                        last_sound_time = time.time()
                        self._trigger_volume_reduction(" + ".join(active_sources))

                    # Restore original volume after RELEASE_DELAY
                    if self._volume_reduced and (time.time() - last_sound_time >= RELEASE_DELAY):
                        self._restore_original_volume()
                        cry_count = 0
                        for name in custom_counts:
                            custom_counts[name] = 0

        except Exception as e:
            logger.error(f"Monitoring loop error: {e}")
            self._last_error = str(e)
        finally:
            self._monitoring = False
            self._restore_original_volume()
            try:
                comtypes.CoUninitialize()
            except Exception:
                pass
