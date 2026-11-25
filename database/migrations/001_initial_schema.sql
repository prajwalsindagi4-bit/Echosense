-- EchoSense Initial Database Schema with Row Level Security (RLS)
-- Run this migration in your Supabase SQL Editor.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 2. Sound Profiles
CREATE TABLE IF NOT EXISTS public.sound_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sound_name TEXT NOT NULL,
  description TEXT DEFAULT '',
  sound_type TEXT NOT NULL CHECK (sound_type IN ('predefined', 'personalized')),
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'recording_saved', 'awaiting_processing', 'processing', 'ready', 'processing_failed')
  ),
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sound_profiles_user_id ON public.sound_profiles(user_id);

ALTER TABLE public.sound_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own sound profiles"
  ON public.sound_profiles FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. Sound Samples
CREATE TABLE IF NOT EXISTS public.sound_samples (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sound_profile_id UUID NOT NULL REFERENCES public.sound_profiles(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  duration NUMERIC NOT NULL DEFAULT 0,
  sample_format TEXT NOT NULL DEFAULT 'webm',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sound_samples_user_id ON public.sound_samples(user_id);
CREATE INDEX IF NOT EXISTS idx_sound_samples_profile_id ON public.sound_samples(sound_profile_id);

ALTER TABLE public.sound_samples ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own sound samples"
  ON public.sound_samples FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Detection Settings (Actions)
CREATE TABLE IF NOT EXISTS public.detection_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sound_profile_id UUID NOT NULL REFERENCES public.sound_profiles(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (
    action_type IN ('reduce_volume', 'pause_audio', 'desktop_notification', 'play_alert', 'wearable_notification')
  ),
  target_volume INTEGER CHECK (target_volume >= 0 AND target_volume <= 100),
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_detection_settings_user_id ON public.detection_settings(user_id);

ALTER TABLE public.detection_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own detection settings"
  ON public.detection_settings FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. Desktop Devices
CREATE TABLE IF NOT EXISTS public.desktop_devices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_name TEXT NOT NULL,
  operating_system TEXT NOT NULL,
  agent_version TEXT NOT NULL,
  connection_status TEXT NOT NULL DEFAULT 'disconnected' CHECK (
    connection_status IN ('not_installed', 'disconnected', 'connected', 'monitoring', 'error')
  ),
  selected_microphone TEXT,
  last_heartbeat TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_desktop_devices_user_id ON public.desktop_devices(user_id);

ALTER TABLE public.desktop_devices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own desktop devices"
  ON public.desktop_devices FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 6. Detection Events
CREATE TABLE IF NOT EXISTS public.detection_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sound_profile_id UUID NOT NULL REFERENCES public.sound_profiles(id) ON DELETE CASCADE,
  confidence NUMERIC NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  action_performed TEXT NOT NULL,
  device_id UUID REFERENCES public.desktop_devices(id) ON DELETE SET NULL,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_detection_events_user_id ON public.detection_events(user_id);
CREATE INDEX IF NOT EXISTS idx_detection_events_detected_at ON public.detection_events(detected_at DESC);

ALTER TABLE public.detection_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own detection events"
  ON public.detection_events FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 7. User Preferences
CREATE TABLE IF NOT EXISTS public.user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own preferences"
  ON public.user_preferences FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

