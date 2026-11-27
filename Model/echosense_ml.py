"""EchoSense ML Core — Extracted from Model/EchoMlModel.ipynb.

Provides:
- Audio decoding to 16kHz mono float32 (via imageio_ffmpeg + soundfile)
- YAMNet loading & environmental sound classification (521 AudioSet classes)
- 3072-dim custom sound feature extraction (mean + std + max of 1024-d YAMNet embeddings)
- Personalized sound enrollment (.npz profile + optional StandardScaler+SVC training)
- Inference for both predefined AudioSet categories and personalized sounds
"""

from __future__ import annotations

import logging
import os
import subprocess
import tempfile
from datetime import datetime
from math import gcd
from pathlib import Path
from typing import Any

import numpy as np

logger = logging.getLogger(__name__)

YAMNET_URL = "https://tfhub.dev/google/yamnet/1"
TARGET_SAMPLE_RATE = 16000

# Mapping from EchoSense predefined category IDs to YAMNet AudioSet display_names
PREDEFINED_YAMNET_MAP: dict[str, list[str]] = {
    "baby_crying": ["Baby cry, infant cry", "Crying, sobbing"],
    "dog_barking": ["Bark", "Dog", "Yip", "Howl", "Growling"],
    "smoke_alarm": ["Smoke detector, smoke alarm", "Alarm"],
    "fire_alarm": ["Fire alarm", "Smoke detector, smoke alarm", "Alarm"],
    "siren": [
        "Siren",
        "Civil defense siren",
        "Police car (siren)",
        "Ambulance (siren)",
        "Fire engine, fire truck (siren)",
    ],
    "glass_breaking": ["Shatter", "Glass", "Breaking"],
    "knocking": ["Knock", "Tap"],
    "doorbell": ["Doorbell", "Ding-dong", "Chime"],
    "car_horn": ["Vehicle horn, car horn, honking"],
    "thunder": ["Thunder", "Thunderstorm"],
}


def load_yamnet():
    """Load YAMNet model from TensorFlow Hub and its class_names list."""
    import pandas as pd
    import tensorflow_hub as hub

    model = hub.load(YAMNET_URL)
    class_map_path = model.class_map_path().numpy().decode("utf-8")
    class_map = pd.read_csv(class_map_path)
    class_names = class_map["display_name"].tolist()
    return model, class_names


def decode_audio_file(file_path: str | Path, target_sr: int = TARGET_SAMPLE_RATE) -> np.ndarray:
    """Decode any audio file (.webm, .m4a, .wav, .mp3, etc.) to 16kHz mono float32."""
    import imageio_ffmpeg
    import soundfile as sf

    input_path = Path(file_path)
    if not input_path.exists():
        raise FileNotFoundError(f"Audio file not found: {input_path}")

    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as temp:
        output_path = Path(temp.name)

    try:
        subprocess.run(
            [
                ffmpeg_exe,
                "-y",
                "-i",
                str(input_path),
                "-vn",
                "-ac",
                "1",
                "-ar",
                str(target_sr),
                str(output_path),
            ],
            capture_output=True,
            check=True,
        )
        audio, _ = sf.read(output_path, dtype="float32")
        return np.asarray(audio, dtype=np.float32).flatten()
    finally:
        output_path.unlink(missing_ok=True)


def fast_resample(audio: np.ndarray, original_rate: int = 48000, target_rate: int = TARGET_SAMPLE_RATE) -> np.ndarray:
    """Resample audio to target_rate using polyphase filtering."""
    from scipy.signal import resample_poly

    audio = np.asarray(audio, dtype=np.float32).flatten()
    if original_rate == target_rate:
        return audio

    common = gcd(original_rate, target_rate)
    return resample_poly(
        audio,
        up=target_rate // common,
        down=original_rate // common,
    ).astype(np.float32)


def extract_custom_sound_features(yamnet_model: Any, audio: np.ndarray) -> np.ndarray:
    """Extract 3072-dim feature vector [mean, std, max] from YAMNet 1024-d embeddings."""
    import tensorflow as tf

    audio = np.asarray(audio, dtype=np.float32).flatten()
    if len(audio) == 0:
        raise ValueError("Audio is empty.")

    # Pad short clips to at least 1 second (16000 samples at 16kHz)
    if len(audio) < TARGET_SAMPLE_RATE:
        audio = np.pad(audio, (0, TARGET_SAMPLE_RATE - len(audio)), mode="constant")

    _, embeddings, _ = yamnet_model(tf.convert_to_tensor(audio, dtype=tf.float32))
    emb_np = embeddings.numpy()

    mean_features = np.mean(emb_np, axis=0)
    std_features = np.std(emb_np, axis=0)
    max_features = np.max(emb_np, axis=0)

    features = np.concatenate([mean_features, std_features, max_features]).astype(np.float32)
    if features.shape[0] != 3072:
        raise ValueError(f"Expected 3072 features, got {features.shape[0]}")
    return features


def detect_environmental_sounds(
    yamnet_model: Any,
    class_names: list[str],
    audio: np.ndarray,
    top_n: int = 10,
) -> list[tuple[str, float]]:
    """Run YAMNet classification and return top (class_name, score) pairs."""
    import tensorflow as tf

    audio = np.asarray(audio, dtype=np.float32).flatten()
    if len(audio) == 0:
        return []

    scores, _, _ = yamnet_model(tf.convert_to_tensor(audio, dtype=tf.float32))
    mean_scores = tf.reduce_mean(scores, axis=0).numpy()
    top_indices = np.argsort(mean_scores)[::-1][:top_n]
    return [(class_names[int(idx)], float(mean_scores[int(idx)])) for idx in top_indices]


def enroll_audio_files(
    yamnet_model: Any,
    audio_files: list[str | Path],
    sound_name: str,
    save_path: str | Path,
) -> Path:
    """Extract 3072-d features from audio files and save an .npz sound profile."""
    features_list: list[np.ndarray] = []
    for path in audio_files:
        audio = decode_audio_file(path, target_sr=TARGET_SAMPLE_RATE)
        # Split long recordings into 1.5s windows if >= 3s, otherwise use full clip
        if len(audio) >= TARGET_SAMPLE_RATE * 3:
            step = TARGET_SAMPLE_RATE
            win = int(TARGET_SAMPLE_RATE * 1.5)
            for start in range(0, len(audio) - win + 1, step):
                chunk = audio[start : start + win]
                if np.max(np.abs(chunk)) > 0.005:
                    features_list.append(extract_custom_sound_features(yamnet_model, chunk))
        if not features_list or len(audio) < TARGET_SAMPLE_RATE * 3:
            features_list.append(extract_custom_sound_features(yamnet_model, audio))

    examples = np.stack(features_list).astype(np.float32)
    profile_centroid = np.mean(examples, axis=0).astype(np.float32)

    out_path = Path(save_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    np.savez(
        out_path,
        sound_name=sound_name,
        profile=profile_centroid,
        examples=examples,
        created_at=datetime.now().isoformat(),
    )
    return out_path


def train_svm_classifier(positive_examples: np.ndarray, background_features: np.ndarray):
    """Train the StandardScaler + RBF SVC pipeline from EchoMlModel.ipynb."""
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import StandardScaler
    from sklearn.svm import SVC

    X = np.vstack([background_features, positive_examples])
    y = np.concatenate([
        np.zeros(len(background_features), dtype=int),
        np.ones(len(positive_examples), dtype=int),
    ])
    classifier = Pipeline([
        ("scaler", StandardScaler()),
        ("svm", SVC(kernel="rbf", C=1.0, gamma="scale", class_weight="balanced")),
    ])
    classifier.fit(X, y)
    return classifier


def cosine_similarity_score(vec_a: np.ndarray, vec_b: np.ndarray) -> float:
    """Compute cosine similarity in [0, 1] between two feature vectors."""
    norm_a = np.linalg.norm(vec_a)
    norm_b = np.linalg.norm(vec_b)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    sim = float(np.dot(vec_a, vec_b) / (norm_a * norm_b))
    return max(0.0, min(1.0, sim))
