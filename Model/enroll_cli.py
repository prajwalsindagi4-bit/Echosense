"""CLI helper for running EchoSense personalized sound enrollment.

Invoked by the Flask backend (in the ML Python environment if needed):
    python enroll_cli.py --sound-name "My Doorbell" --output path/to/profile.npz file1.webm file2.webm
"""

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from echosense_ml import enroll_audio_files, load_yamnet


def main():
    parser = argparse.ArgumentParser(description="Enroll personalized sound samples with YAMNet")
    parser.add_argument("--sound-name", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("files", nargs="+")
    args = parser.parse_args()

    yamnet_model, _ = load_yamnet()
    out_path = enroll_audio_files(
        yamnet_model=yamnet_model,
        audio_files=args.files,
        sound_name=args.sound_name,
        save_path=args.output,
    )
    print(json.dumps({"status": "ready", "profile_path": str(out_path)}))


if __name__ == "__main__":
    main()
