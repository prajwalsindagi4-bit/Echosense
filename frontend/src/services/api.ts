const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function getAuthHeaders(): Promise<HeadersInit> {
  // Import dynamically to avoid circular deps
  const { supabase } = await import('./supabase');
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: { ...headers, ...(options.headers || {}) },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error || `Request failed with status ${response.status}`
    );
  }

  return response.json();
}

// Profile
export const profileApi = {
  get: () => request<any>('/profile'),
  update: (data: any) =>
    request<any>('/profile', { method: 'PUT', body: JSON.stringify(data) }),
};

// Sound Profiles
export const soundsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<any>(`/sounds${qs}`);
  },
  get: (id: string) => request<any>(`/sounds/${id}`),
  create: (data: any) =>
    request<any>('/sounds', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: any) =>
    request<any>(`/sounds/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<any>(`/sounds/${id}`, { method: 'DELETE' }),
};

// Sound Samples
export const samplesApi = {
  list: (soundId: string) => request<any>(`/sounds/${soundId}/samples`),
  upload: async (soundId: string, file: Blob, metadata: any) => {
    const { supabase } = await import('./supabase');
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    const formData = new FormData();
    formData.append('audio', file);
    formData.append('metadata', JSON.stringify(metadata));
    const response = await fetch(`${API_BASE}/sounds/${soundId}/samples`, {
      method: 'POST',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: formData,
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Upload failed');
    }
    return response.json();
  },
  delete: (sampleId: string) =>
    request<any>(`/samples/${sampleId}`, { method: 'DELETE' }),
};

// Enrollment
export const enrollmentApi = {
  start: (soundId: string) =>
    request<any>(`/sounds/${soundId}/enrollment`, { method: 'POST' }),
  status: (soundId: string) =>
    request<any>(`/sounds/${soundId}/enrollment-status`),
};

// Actions
export const actionsApi = {
  list: () => request<any>('/actions'),
  create: (data: any) =>
    request<any>('/actions', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: any) =>
    request<any>(`/actions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<any>(`/actions/${id}`, { method: 'DELETE' }),
};

// Detection History
export const detectionsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<any>(`/detections${qs}`);
  },
};

// Desktop Devices
export const devicesApi = {
  list: () => request<any>('/devices'),
  register: (data: any) =>
    request<any>('/devices/register', { method: 'POST', body: JSON.stringify(data) }),
  heartbeat: (data: any) =>
    request<any>('/devices/heartbeat', { method: 'POST', body: JSON.stringify(data) }),
  status: (id: string) => request<any>(`/devices/${id}/status`),
};

// User Preferences
export const preferencesApi = {
  get: () => request<any>('/preferences'),
  update: (data: any) =>
    request<any>('/preferences', { method: 'PUT', body: JSON.stringify(data) }),
};

