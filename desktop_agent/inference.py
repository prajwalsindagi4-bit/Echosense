"""EchoSense Desktop Agent — ML Inference Engine (YAMNet + Custom SVM/Cosine)."""

import logging
import os
import sys
from pathlib import Path
import numpy as np

logger = logging.getLogger(__name__)

# Allow importing shared ML core from ../Model/echosense_ml.py
_REPO_ROOT = Path(__file__).resolve().parent.parent
_MODEL_DIR = _REPO_ROOT / "Model"
if str(_MODEL_DIR) not in sys.path:
    sys.path.insert(0, str(_MODEL_DIR))

from echosense_ml import (
    PREDEFINED_YAMNET_MAP,
    cosine_similarity_score,
    detect_environmental_sounds,
    extract_custom_sound_features,
    load_yamnet,
    train_svm_classifier,
)


class InferenceEngine:
    """Runs YAMNet predefined sound detection + personalized SVM/centroid matching."""

    def __init__(self):
        self._yamnet = None
        self._class_names: list[str] = []
        self._custom_profiles: dict[str, dict] = {}  # key -> {profile, examples, svm}
        self._background_features: np.ndarray | None = None
        self._loaded = False

    def load_model(self, model_path: str) -> bool:
        """Load YAMNet from TensorFlow Hub and any enrolled custom .npz profiles."""
        try:
            logger.info("Loading YAMNet model from TensorFlow Hub...")
            self._yamnet, self._class_names = load_yamnet()
            logger.info(f"YAMNet loaded with {len(self._class_names)} AudioSet classes.")

            self.reload_custom_profiles(model_path)
            self._loaded = True
            return True
        except Exception as e:
            logger.error(f"Failed to load YAMNet model: {e}")
            self._loaded = False
            return False

    def reload_custom_profiles(self, model_path: str | Path) -> int:
        """Load enrolled .npz profiles and train SVM classifiers when background_features.npy exists."""
        search_dirs = [Path(model_path), _MODEL_DIR / "profiles"]
        self._custom_profiles.clear()

        # Check for background_features.npy in any search dir
        for d in search_dirs:
            bg_file = d / "background_features.npy"
            if bg_file.exists():
                self._background_features = np.load(bg_file)
                logger.info(f"Loaded {len(self._background_features)} background samples from {bg_file}")
                break

        for d in search_dirs:
            if not d.exists():
                continue
            for npz_file in d.rglob("*.npz"):
                try:
                    data = np.load(npz_file, allow_pickle=True)
                    key = npz_file.stem
                    sound_name = str(data["sound_name"]) if "sound_name" in data else key
                    centroid = np.asarray(data["profile"], dtype=np.float32)
                    examples = np.asarray(data["examples"], dtype=np.float32) if "examples" in data else None

                    svm = None
                    if (
                        self._background_features is not None
                        and examples is not None
                        and len(examples) >= 2
                    ):
                        svm = train_svm_classifier(examples, self._background_features)

                    entry = {
                        "sound_name": sound_name,
                        "profile": centroid,
                        "examples": examples,
                        "svm": svm,
                    }
                    self._custom_profiles[key] = entry
                    self._custom_profiles[sound_name.lower()] = entry
                except Exception as e:
                    logger.warning(f"Failed to load profile {npz_file}: {e}")

        logger.info(f"Loaded {len(self._custom_profiles)} custom profile entries.")
        return len(self._custom_profiles)

    def predict(self, audio_chunk: np.ndarray, top_n: int = 20) -> list[tuple[str, float]]:
        """Run YAMNet environmental sound classification on a 16kHz float32 chunk."""
        if not self._loaded or self._yamnet is None:
            return []
        try:
            return detect_environmental_sounds(
                self._yamnet, self._class_names, audio_chunk, top_n=top_n
            )
        except Exception as e:
            logger.error(f"YAMNet inference error: {e}")
            return []

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    def predict_with_profiles(
        self,
        audio_chunk: np.ndarray,
        sound_profiles: list[dict],
    ) -> list[dict]:
        """Match a 16kHz audio chunk against enabled predefined & personalized profiles."""
        if not self._loaded or self._yamnet is None:
            return []

        yamnet_preds = self.predict(audio_chunk, top_n=521)
        score_by_class = {label: score for label, score in yamnet_preds}

        # Extract 3072-d features only if user has personalized profiles loaded
        has_personalized = any(
            p.get("is_enabled", True) and p.get("sound_type") == "personalized"
            for p in sound_profiles
        )
        custom_features = None
        if has_personalized and self._custom_profiles:
            try:
                custom_features = extract_custom_sound_features(self._yamnet, audio_chunk)
            except Exception as e:
                logger.debug(f"Custom feature extraction skipped: {e}")

        matches = []
        for profile in sound_profiles:
            if not profile.get("is_enabled", True):
                continue

            profile_id = profile["id"]
            sound_name = profile.get("sound_name", "")
            sound_type = profile.get("sound_type", "")
            category = profile.get("category", "").lower()

            if sound_type == "predefined":
                target_classes = PREDEFINED_YAMNET_MAP.get(category, [])
                best_label = None
                best_score = 0.0
                for cls_name in target_classes:
                    s = score_by_class.get(cls_name, 0.0)
                    if s > best_score:
                        best_score = s
                        best_label = cls_name

                if best_label and best_score > 0.0:
                    matches.append({
                        "profile_id": profile_id,
                        "sound_name": sound_name or best_label,
                        "predicted_label": best_label,
                        "confidence": best_score,
                        "sound_type": sound_type,
                    })

            elif sound_type == "personalized" and custom_features is not None:
                entry = (
                    self._custom_profiles.get(profile_id)
                    or self._custom_profiles.get(sound_name.lower())
                )
                if not entry:
                    continue

                if entry["svm"] is not None:
                    feat_2d = custom_features.reshape(1, -1)
                    pred = int(entry["svm"].predict(feat_2d)[0])
                    decision = float(entry["svm"].decision_function(feat_2d)[0])
                    if pred == 1 and decision > 0:
                        # Map positive SVM decision margin to [0.5, 0.99]
                        conf = float(min(0.99, 1.0 / (1.0 + np.exp(-decision))))
                        matches.append({
                            "profile_id": profile_id,
                            "sound_name": sound_name,
                            "predicted_label": sound_name,
                            "confidence": conf,
                            "sound_type": sound_type,
                        })
                else:
                    sim = cosine_similarity_score(custom_features, entry["profile"])
                    matches.append({
                        "profile_id": profile_id,
                        "sound_name": sound_name,
                        "predicted_label": sound_name,
                        "confidence": sim,
                        "sound_type": sound_type,
                    })

        matches.sort(key=lambda x: x["confidence"], reverse=True)
        return matches
