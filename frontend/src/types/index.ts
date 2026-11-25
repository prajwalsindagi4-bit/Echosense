// Sound and audio types
export type SoundType = 'predefined' | 'personalized';

export type SoundStatus =
  | 'draft'
  | 'recording_saved'
  | 'awaiting_processing'
  | 'processing'
  | 'ready'
  | 'processing_failed';

export type ConnectionStatus =
  | 'not_installed'
  | 'disconnected'
  | 'connected'
  | 'monitoring'
  | 'error';

export type ActionType =
  | 'reduce_volume'
  | 'pause_audio'
  | 'desktop_notification'
  | 'play_alert'
  | 'wearable_notification';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface SoundProfile {
  id: string;
  user_id: string;
  sound_name: string;
  description?: string;
  sound_type: SoundType;
  category: string;
  status: SoundStatus;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface SoundSample {
  id: string;
  user_id: string;
  sound_profile_id: string;
  storage_path: string;
  duration: number;
  sample_format: string;
  file_size?: number;
  created_at: string;
}

export interface DetectionSetting {
  id: string;
  user_id: string;
  sound_profile_id: string;
  action_type: ActionType;
  target_volume?: number;
  notification_text?: string;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface DetectionEvent {
  id: string;
  user_id: string;
  sound_profile_id: string;
  sound_name?: string;
  confidence: number;
  action_performed: string;
  device_id?: string;
  device_name?: string;
  detected_at: string;
}

export interface DesktopDevice {
  id: string;
  user_id: string;
  device_name: string;
  operating_system: string;
  agent_version: string;
  connection_status: ConnectionStatus;
  selected_microphone?: string;
  last_heartbeat?: string;
  created_at: string;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  preferences: {
    cloud_backup: boolean;
    recording_storage: 'local' | 'cloud';
    desktop_notifications: boolean;
    detection_alerts: boolean;
    preferred_microphone?: string;
    default_volume_reduction: number;
  };
  updated_at: string;
}

// API response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

// Predefined sound categories
export const PREDEFINED_CATEGORIES = [
  { id: 'baby_crying', name: 'Baby Crying', icon: 'Baby', available: true },
  { id: 'dog_barking', name: 'Dog Barking', icon: 'Dog', available: true },
  { id: 'smoke_alarm', name: 'Smoke Alarm', icon: 'Flame', available: true },
  { id: 'siren', name: 'Siren', icon: 'Siren', available: true },
  { id: 'glass_breaking', name: 'Glass Breaking', icon: 'Wine', available: true },
  { id: 'knocking', name: 'Knocking', icon: 'DoorOpen', available: true },
  { id: 'doorbell', name: 'Doorbell', icon: 'Bell', available: false },
  { id: 'car_horn', name: 'Car Horn', icon: 'Car', available: false },
  { id: 'thunder', name: 'Thunder', icon: 'CloudLightning', available: false },
  { id: 'fire_alarm', name: 'Fire Alarm', icon: 'AlarmSmoke', available: true },
] as const;

export type PredefinedCategory = typeof PREDEFINED_CATEGORIES[number]['id'];

