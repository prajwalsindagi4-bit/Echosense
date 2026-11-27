# EchoSense Desktop Agent
# Windows Python agent for local microphone monitoring and sound detection.

## Overview

The EchoSense Desktop Agent is a standalone Python application that:

1. **Authenticates** with the EchoSense backend using Supabase credentials
2. **Syncs sound profiles** and detection actions from the server
3. **Captures microphone audio** continuously using `sounddevice`
4. **Runs ML inference** locally using the user's enrolled sound models
5. **Executes configured actions** (volume ducking, desktop notifications, media pause)
6. **Reports detection events** back to the server
7. **Sends heartbeats** to maintain device connection status

## Installation

```bash
cd desktop_agent
pip install -r requirements.txt
```

## Configuration

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Then edit `.env` with your EchoSense account email/password and backend URL.

## Running

```bash
python main.py
```

Or run with the system tray interface:

```bash
python main.py --tray
```

## Project Structure

```
desktop_agent/
  main.py              # Entry point
  config.py            # Configuration and env loading
  auth.py              # Supabase authentication
  api_client.py        # Backend API client
  audio_capture.py     # Microphone capture with sounddevice
  inference.py         # ML inference wrapper (loads user's model)
  actions.py           # Windows volume control, notifications, media ducking
  agent.py             # Main agent loop orchestrating all components
  requirements.txt     # Python dependencies
  .env.example         # Example environment configuration
```

## Architecture

```
Microphone -> Audio Capture -> Feature Extraction -> ML Inference
                                                        |
                                                   Detection?
                                                   /        \
                                               Yes            No
                                              /                \
                                     Execute Action         Continue
                                     Log to Server
```

Audio never leaves the device. Only detection metadata (sound name, confidence, timestamp)
is sent to the EchoSense backend.
