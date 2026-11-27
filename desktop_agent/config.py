"""EchoSense Desktop Agent — Configuration."""

import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    # Backend API
    API_URL = os.getenv("ECHOSENSE_API_URL", "http://localhost:5000/api")

    # Supabase Auth
    SUPABASE_URL = os.getenv("SUPABASE_URL", "")
    SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")

    # User credentials
    EMAIL = os.getenv("ECHOSENSE_EMAIL", "")
    PASSWORD = os.getenv("ECHOSENSE_PASSWORD", "")

    # Audio
    SAMPLE_RATE = int(os.getenv("SAMPLE_RATE", "16000"))
    CHUNK_DURATION = float(os.getenv("CHUNK_DURATION", "1.0"))
    DETECTION_THRESHOLD = float(os.getenv("DETECTION_THRESHOLD", "0.75"))

    # Heartbeat
    HEARTBEAT_INTERVAL = int(os.getenv("HEARTBEAT_INTERVAL", "30"))

    # ML
    MODEL_PATH = os.getenv("MODEL_PATH", "models/")

    # Logging
    LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")
