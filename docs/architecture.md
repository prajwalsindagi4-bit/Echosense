# EchoSense Architecture

## Overview

EchoSense uses a privacy-first hybrid architecture:

- **Frontend (`frontend/`)**: React + Vite + TypeScript + Tailwind CSS.
- **Backend (`backend/`)**: Python Flask REST API with Supabase JWT verification.
- **Database (`database/`)**: Supabase PostgreSQL with Row Level Security (RLS) enforcing strict per-user isolation.
- **Desktop Agent (`desktop_agent/`)**: Future Windows Python agent for local microphone monitoring and Windows volume control.
- **ML Pipeline (Separate Jupyter Notebook)**: Pretrained audio feature extraction (YAMNet / PANNs / BEATs / CLAP) + per-user personalized classifier.

