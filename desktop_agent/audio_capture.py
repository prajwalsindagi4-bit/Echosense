"""EchoSense Desktop Agent — Microphone Audio Capture."""

import logging
import threading
import queue
import numpy as np

logger = logging.getLogger(__name__)

try:
    import sounddevice as sd
except ImportError:
    sd = None
    logger.warning("sounddevice not installed. Audio capture disabled.")


class AudioCapture:
    """Captures audio from the microphone in fixed-length chunks."""

    def __init__(self, sample_rate: int = 16000, chunk_duration: float = 1.0,
                 device: int | str | None = None):
        self.sample_rate = sample_rate
        self.chunk_duration = chunk_duration
        self.chunk_samples = int(sample_rate * chunk_duration)
        self.device = device
        self._queue: queue.Queue[np.ndarray] = queue.Queue(maxsize=50)
        self._stream = None
        self._running = False

    def list_devices(self) -> list[dict]:
        """List available audio input devices."""
        if sd is None:
            return []
        devices = sd.query_devices()
        input_devices = []
        for i, d in enumerate(devices):
            if d["max_input_channels"] > 0:
                input_devices.append({
                    "index": i,
                    "name": d["name"],
                    "channels": d["max_input_channels"],
                    "sample_rate": d["default_samplerate"],
                })
        return input_devices

    def _audio_callback(self, indata, frames, time_info, status):
        """Called by sounddevice for each audio block."""
        if status:
            logger.debug(f"Audio status: {status}")
        # indata shape: (frames, channels) — take mono channel 0
        audio = indata[:, 0].copy()
        try:
            self._queue.put_nowait(audio)
        except queue.Full:
            # Drop oldest chunk if queue is full
            try:
                self._queue.get_nowait()
            except queue.Empty:
                pass
            self._queue.put_nowait(audio)

    def start(self):
        """Start capturing audio from the microphone."""
        if sd is None:
            raise RuntimeError("sounddevice is not installed")

        self._running = True
        self._stream = sd.InputStream(
            samplerate=self.sample_rate,
            blocksize=self.chunk_samples,
            device=self.device,
            channels=1,
            dtype="float32",
            callback=self._audio_callback,
        )
        self._stream.start()
        logger.info(
            f"Audio capture started: {self.sample_rate}Hz, "
            f"{self.chunk_duration}s chunks, device={self.device or 'default'}"
        )

    def stop(self):
        """Stop capturing audio."""
        self._running = False
        if self._stream:
            self._stream.stop()
            self._stream.close()
            self._stream = None
        logger.info("Audio capture stopped.")

    def get_chunk(self, timeout: float = 2.0) -> np.ndarray | None:
        """Get the next audio chunk. Returns None on timeout."""
        try:
            return self._queue.get(timeout=timeout)
        except queue.Empty:
            return None

    @property
    def is_running(self) -> bool:
        return self._running and self._stream is not None
